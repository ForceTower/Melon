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

// Grouped in one file because each is a one-line delegation; the behavioral
// contract lives on `MaterialsService`.

class GetMaterialsOverviewUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(): Outcome<MaterialsOverview, MaterialsError> = service.overview()
}

class GetMaterialsDisciplineUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(disciplineId: String): Outcome<MaterialsDisciplineDetails, MaterialsError> =
        service.discipline(disciplineId)
}

class GetMaterialUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(materialId: String): Outcome<Material, MaterialsError> = service.material(materialId)
}

class GetSavedMaterialsUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(): Outcome<List<Material>, MaterialsError> = service.saved()
}

// Returns the authoritative new count so callers can reconcile their optimistic ±1.
class SetMaterialUsefulUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(
        materialId: String,
        isUseful: Boolean,
    ): Outcome<Int, MaterialsError> = service.setUseful(materialId, isUseful)
}

class SetMaterialSavedUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(
        materialId: String,
        isSaved: Boolean,
    ): Outcome<Unit, MaterialsError> = service.setSaved(materialId, isSaved)
}

class ReportMaterialUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(
        materialId: String,
        reason: MaterialReportReason,
    ): Outcome<Unit, MaterialsError> = service.report(materialId, reason)
}

class OpenMaterialUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(materialId: String): Outcome<FetchedMaterialFile, MaterialsError> =
        service.open(materialId)
}

class SubmitMaterialUseCase @Inject internal constructor(
    private val service: MaterialsService,
) {
    suspend operator fun invoke(submission: MaterialSubmission): Outcome<Material, MaterialsError> =
        service.submit(submission)
}

// Read from the local mirror rather than the network: the semester list is
// already synced for Turmas, so this works offline and costs nothing.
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
