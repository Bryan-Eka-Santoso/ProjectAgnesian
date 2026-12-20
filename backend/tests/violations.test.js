process.env.JWT_ACCESS_SECRET = 'test-secret-yang-panjangnya-lebih-dari-32-karakter';

jest.mock('../src/lib/prisma', () => ({
  user: { findUnique: jest.fn() },
  teacher: { findUnique: jest.fn() },
  student: { findMany: jest.fn(), findFirst: jest.fn() },
  violationType: { findMany: jest.fn(), findUnique: jest.fn() },
  violation: { create: jest.fn() },
}));
jest.mock('../src/modules/notifications/notifications.service', () => ({ notify: jest.fn() }));
jest.mock('../src/modules/notifications/notifications.recipients', () => ({
  guardianUserIdsOfStudents: jest.fn(),
}));

const jwt = require('jsonwebtoken');
const request = require('supertest');
const prisma = require('../src/lib/prisma');
const app = require('../src/app');
const { notify } = require('../src/modules/notifications/notifications.service');
const recipients = require('../src/modules/notifications/notifications.recipients');
const { todayLocal } = require('../src/utils/date');

const d = (ymd) => new Date(`${ymd}T00:00:00.000Z`);

function loginAs(role, id = 10) {
  prisma.user.findUnique.mockResolvedValue({ id, role, status: 'ACTIVE' });
  return `Bearer ${jwt.sign({ role }, process.env.JWT_ACCESS_SECRET, { subject: String(id), expiresIn: 900 })}`;
}

const today = todayLocal();

beforeEach(() => {
  jest.resetAllMocks();
  prisma.teacher.findUnique.mockResolvedValue({ id: 5 });
  prisma.student.findFirst.mockResolvedValue({
    id: 41,
    user: { name: 'Budi Santoso' },
  });
  prisma.violationType.findUnique.mockResolvedValue({
    id: 3,
    name: 'Terlambat masuk kelas',
    points: 5,
  });
  prisma.violation.create.mockResolvedValue({
    id: 77,
    studentId: 41,
    violationTypeId: 3,
    reporterId: 5,
    date: d(today),
    points: 5,
    description: 'Terlambat 15 menit',
  });
  recipients.guardianUserIdsOfStudents.mockResolvedValue([301, 302]);
});

describe('GET /api/v1/violations/students', () => {
  it('200: guru mendapat daftar siswa pada kelas yang diampu/diwalikan', async () => {
    prisma.student.findMany.mockResolvedValue([
      {
        id: 41,
        nis: '2026001',
        user: { name: 'Budi Santoso' },
        classMemberships: [{ classGroup: { name: 'XI-1' } }],
      },
    ]);

    const res = await request(app)
      .get('/api/v1/violations/students')
      .set('Authorization', loginAs('TEACHER', 10));

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([
      { id: 41, nis: '2026001', name: 'Budi Santoso', className: 'XI-1' },
    ]);
  });

  it('401 tanpa token', async () => {
    const res = await request(app).get('/api/v1/violations/students');
    expect(res.status).toBe(401);
  });

  it.each(['STUDENT', 'GUARDIAN', 'ADMIN'])('403 untuk role %s', async (role) => {
    const res = await request(app)
      .get('/api/v1/violations/students')
      .set('Authorization', loginAs(role));
    expect(res.status).toBe(403);
  });
});

describe('GET /api/v1/violations/types', () => {
  it('200: guru mendapat daftar jenis pelanggaran', async () => {
    prisma.violationType.findMany.mockResolvedValue([
      { id: 1, name: 'Atribut tidak lengkap', points: 10 },
      { id: 3, name: 'Terlambat masuk kelas', points: 5 },
    ]);

    const res = await request(app)
      .get('/api/v1/violations/types')
      .set('Authorization', loginAs('TEACHER', 10));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });
});

describe('POST /api/v1/violations (F-PLG-02)', () => {
  const post = (body, auth) =>
    request(app).post('/api/v1/violations').set('Authorization', auth).send(body);

  const valid = {
    studentId: 41,
    violationTypeId: 3,
    date: today,
    description: 'Terlambat 15 menit',
  };

  it('201: mencatat pelanggaran, menyalin poin dari master, dan mengirim notifikasi VIOLATION ke wali murid', async () => {
    const res = await post(valid, loginAs('TEACHER', 10));

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: 77,
      studentId: 41,
      studentName: 'Budi Santoso',
      violationTypeId: 3,
      violationName: 'Terlambat masuk kelas',
      points: 5,
      date: today,
      description: 'Terlambat 15 menit',
      guardianCount: 2,
    });

    expect(prisma.violation.create).toHaveBeenCalledWith({
      data: {
        studentId: 41,
        violationTypeId: 3,
        reporterId: 5,
        date: d(today),
        points: 5,
        description: 'Terlambat 15 menit',
      },
    });

    expect(recipients.guardianUserIdsOfStudents).toHaveBeenCalledWith([41]);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith([301, 302], {
      type: 'VIOLATION',
      title: 'Pemberitahuan Pelanggaran Siswa',
      body: 'Budi Santoso tercatat melakukan pelanggaran "Terlambat masuk kelas" dengan bobot 5 poin.',
      referenceId: 77,
    });
  });

  it('201: tidak mengirim notifikasi jika siswa belum memiliki wali murid terhubung', async () => {
    recipients.guardianUserIdsOfStudents.mockResolvedValue([]);
    prisma.violation.create.mockResolvedValue({
      id: 78,
      studentId: 41,
      violationTypeId: 3,
      reporterId: 5,
      date: d(today),
      points: 5,
      description: null,
    });

    const res = await post({ ...valid, description: '' }, loginAs('TEACHER', 10));

    expect(res.status).toBe(201);
    expect(res.body.data.guardianCount).toBe(0);
    expect(prisma.violation.create.mock.calls[0][0].data.description).toBeNull();
    expect(notify).not.toHaveBeenCalled();
  });

  it('400: input tidak valid', async () => {
    const res = await post({ studentId: -1, violationTypeId: 0, date: '20-12-2026' }, loginAs('TEACHER'));
    expect(res.status).toBe(400);
    expect(prisma.violation.create).not.toHaveBeenCalled();
  });

  it('400: tanggal di masa depan ditolak', async () => {
    const res = await post({ ...valid, date: '2099-01-01' }, loginAs('TEACHER'));
    expect(res.status).toBe(400);
    expect(prisma.violation.create).not.toHaveBeenCalled();
  });

  it('400: tanggal kalender tidak valid ditolak', async () => {
    const res = await post({ ...valid, date: '2026-02-30' }, loginAs('TEACHER'));
    expect(res.status).toBe(400);
    expect(prisma.violation.create).not.toHaveBeenCalled();
  });

  it('403: siswa di luar kelas yang diampu/diwalikan guru ditolak', async () => {
    prisma.student.findFirst.mockResolvedValue(null);

    const res = await post(valid, loginAs('TEACHER'));
    expect(res.status).toBe(403);
    expect(prisma.violation.create).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it('404: jenis pelanggaran tidak ditemukan', async () => {
    prisma.violationType.findUnique.mockResolvedValue(null);

    const res = await post(valid, loginAs('TEACHER'));
    expect(res.status).toBe(404);
    expect(prisma.violation.create).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it('401 tanpa token', async () => {
    const res = await request(app).post('/api/v1/violations').send(valid);
    expect(res.status).toBe(401);
  });

  it.each(['STUDENT', 'GUARDIAN', 'ADMIN'])('403 untuk role %s', async (role) => {
    const res = await post(valid, loginAs(role));
    expect(res.status).toBe(403);
  });
});
