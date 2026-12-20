package id.sch.santaagnes.sim.ui.teacher.pelanggaran

import id.sch.santaagnes.sim.data.remote.ApiResponse
import id.sch.santaagnes.sim.data.remote.HasilPelanggaranDto
import id.sch.santaagnes.sim.data.remote.InputPelanggaranRequest
import id.sch.santaagnes.sim.data.remote.JenisPelanggaranGuruDto
import id.sch.santaagnes.sim.data.remote.PelanggaranApi
import id.sch.santaagnes.sim.data.remote.SiswaPelanggaranDto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import retrofit2.HttpException
import retrofit2.Response
import java.io.IOException

@OptIn(ExperimentalCoroutinesApi::class)
class InputPelanggaranViewModelTest {

    private val dispatcher = StandardTestDispatcher()

    @Before
    fun setUp() {
        Dispatchers.setMain(dispatcher)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun loadDataSuccessPopulatesSiswaAndJenis() = runTest {
        val siswa = listOf(SiswaPelanggaranDto(1, "2026001", "Budi Santoso", "XI-1"))
        val jenis = listOf(JenisPelanggaranGuruDto(3, "Terlambat masuk kelas", 5))
        val vm = InputPelanggaranViewModel(FakePelanggaranApi(siswa = siswa, jenis = jenis))

        vm.loadData()
        advanceUntilIdle()

        val state = vm.uiState.value
        assertFalse(state.loading)
        assertNull(state.error)
        assertEquals(siswa, state.siswa)
        assertEquals(jenis, state.jenis)
    }

    @Test
    fun loadDataNetworkFailureSetsIndonesianError() = runTest {
        val vm = InputPelanggaranViewModel(FakePelanggaranApi(loadError = IOException("timeout")))

        vm.loadData()
        advanceUntilIdle()

        val state = vm.uiState.value
        assertFalse(state.loading)
        assertEquals("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.", state.error)
    }

    @Test
    fun simpanSuccessReturnsHasilAndInvokesCallback() = runTest {
        val expected = HasilPelanggaranDto(
            id = 77,
            studentId = 1,
            studentName = "Budi Santoso",
            violationTypeId = 3,
            violationName = "Terlambat masuk kelas",
            points = 5,
            date = "2026-12-20",
            description = "Terlambat 15 menit",
            guardianCount = 2
        )
        val vm = InputPelanggaranViewModel(FakePelanggaranApi(hasil = expected))
        var callbackResult: HasilPelanggaranDto? = null

        vm.simpan(
            InputPelanggaranRequest(1, 3, "2026-12-20", "Terlambat 15 menit")
        ) { callbackResult = it }
        advanceUntilIdle()

        val state = vm.uiState.value
        assertFalse(state.saving)
        assertNull(state.error)
        assertEquals(expected, state.hasil)
        assertEquals(expected, callbackResult)
    }

    @Test
    fun simpanHttpErrorUsesServerMessage() = runTest {
        val errorJson = """{"success":false,"error":{"code":"FORBIDDEN","message":"Siswa tidak ditemukan pada kelas yang menjadi tanggung jawab guru."}}"""
        val httpError = HttpException(
            Response.error<Any>(403, errorJson.toResponseBody("application/json".toMediaType()))
        )
        val vm = InputPelanggaranViewModel(FakePelanggaranApi(saveError = httpError))

        vm.simpan(InputPelanggaranRequest(99, 3, "2026-12-20", null)) {}
        advanceUntilIdle()

        val state = vm.uiState.value
        assertFalse(state.saving)
        assertEquals("Siswa tidak ditemukan pada kelas yang menjadi tanggung jawab guru.", state.error)
    }

    private class FakePelanggaranApi(
        private val siswa: List<SiswaPelanggaranDto> = emptyList(),
        private val jenis: List<JenisPelanggaranGuruDto> = emptyList(),
        private val hasil: HasilPelanggaranDto? = null,
        private val loadError: Exception? = null,
        private val saveError: Exception? = null
    ) : PelanggaranApi {
        override suspend fun getSiswa(): ApiResponse<List<SiswaPelanggaranDto>> {
            loadError?.let { throw it }
            return ApiResponse(success = true, data = siswa)
        }

        override suspend fun getJenis(): ApiResponse<List<JenisPelanggaranGuruDto>> {
            loadError?.let { throw it }
            return ApiResponse(success = true, data = jenis)
        }

        override suspend fun simpan(body: InputPelanggaranRequest): ApiResponse<HasilPelanggaranDto> {
            saveError?.let { throw it }
            return ApiResponse(success = true, data = hasil)
        }
    }
}
