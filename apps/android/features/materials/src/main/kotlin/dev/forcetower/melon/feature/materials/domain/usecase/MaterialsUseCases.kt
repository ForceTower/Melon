package dev.forcetower.melon.feature.materials.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.database.dao.SemesterDao
import dev.forcetower.melon.feature.materials.data.network.MaterialsService
import dev.forcetower.melon.feature.materials.domain.model.FetchedMaterialFile
import dev.forcetower.melon.feature.materials.domain.model.Material
import dev.forcetower.melon.feature.materials.domain.model.MaterialReportReason
import dev.forcetower.melon.feature.materials.domain.model.MaterialSubmission
import dev.forcetower.melon.feature.materials.domain.model.MaterialsDisciplineDetails
import dev.forcetower.melon.feature.materials.domain.model.MaterialsError
import dev.forcetower.melon.feature.materials.domain.model.MaterialsOverview
import javax.inject.Inject

// Materiais is online-only, so the acervo use cases are all live requests —
// no flows, no mirror. Grouped in one file because each is a one-line
// delegation; the behavioral contract lives on `MaterialsService`. The lone
// exception is `GetUploadSemestersUseCase`, which reads the already-mirrored
// semester list instead of asking the server for something it has locally.

// Hub payload: the student's current-semester disciplines with per-type
// tallies, plus the saved-bookmarks count.
class GetMaterialsOverviewUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(): Outcome<MaterialsOverview, MaterialsError> = service.overview()
}

// One discipline's shelf: published acervo + the student's own
// pending/rejected submissions.
class GetMaterialsDisciplineUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(disciplineId: String): Outcome<MaterialsDisciplineDetails, MaterialsError> =
        service.discipline(disciplineId)
}

// One material by id — hydrates the detail screen from a `unes://materials/<id>`
// deeplink, where neither a seed nor a shelf exists yet.
class GetMaterialUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(materialId: String): Outcome<Material, MaterialsError> = service.material(materialId)
}

// The server-side bookmark shelf, in server order.
class GetSavedMaterialsUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(): Outcome<List<Material>, MaterialsError> = service.saved()
}

// "Útil" vote toggle — returns the authoritative new count so callers can
// reconcile their optimistic ±1.
class SetMaterialUsefulUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(
        materialId: String,
        isUseful: Boolean,
    ): Outcome<Int, MaterialsError> = service.setUseful(materialId, isUseful)
}

// "Salvar" server bookmark toggle.
class SetMaterialSavedUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(
        materialId: String,
        isSaved: Boolean,
    ): Outcome<Unit, MaterialsError> = service.setSaved(materialId, isSaved)
}

// Anonymous moderation report.
class ReportMaterialUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(
        materialId: String,
        reason: MaterialReportReason,
    ): Outcome<Unit, MaterialsError> = service.report(materialId, reason)
}

// Downloads the file behind a material (counts as a download server-side).
// The caller writes the bytes to a temp file and hands it to the platform
// viewer.
class OpenMaterialUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(materialId: String): Outcome<FetchedMaterialFile, MaterialsError> =
        service.open(materialId)
}

// Presigned-slot upload + metadata registration; returns the created material
// as `pending`.
class SubmitMaterialUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(submission: MaterialSubmission): Outcome<Material, MaterialsError> =
        service.submit(submission)
}

// The semester labels offered as quick-picks in the upload sheet, newest
// first. Read from the local mirror rather than the network: the semester
// list is already synced for Turmas, so this works offline and costs nothing.
//
// These are suggestions, not a whitelist — the field itself is free text,
// because a student can legitimately upload something from a term that never
// made it into their mirror.
class GetUploadSemestersUseCase @Inject internal constructor(
    private val semesterDao: SemesterDao,
) {
    suspend operator fun invoke(): List<String> = semesterDao.listAll().map { semesterLabel(it.code) }.distinct()
}

// "20261" → "2026.1". Everything else passes through as-is: postgrad
// ("26.2PGM"), EaD ("20242AD") and Medicina ("2026M") codes are already the
// label students see, and mangling them would be worse than leaving them.
private fun semesterLabel(code: String): String {
    if (code.length == 5 && code.all { it.isDigit() }) {
        return "${code.take(4)}.${code.last()}"
    }
    return code
}
