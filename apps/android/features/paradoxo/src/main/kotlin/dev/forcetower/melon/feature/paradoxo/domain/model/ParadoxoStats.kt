package dev.forcetower.melon.feature.paradoxo.domain.model

import kotlin.math.roundToInt
import kotlin.math.sqrt

enum class ParadoxoTier {
    Generous,
    Fair,
    Balanced,
    Demanding,
    Strict,
    ;

    companion object {
        fun of(mean: Double): ParadoxoTier =
            when {
                mean >= 8.5 -> Generous
                mean >= 7.0 -> Fair
                mean >= 5.5 -> Balanced
                mean >= 3.5 -> Demanding
                else -> Strict
            }
    }
}

enum class ParadoxoShapeKind {
    Bimodal,
    Strict,
    Lenient,
    Balanced,
    Regular,
}

object ParadoxoStats {

    // Expects an 11-bucket (grade 0…10) share distribution.
    fun shapeKind(distribution: List<Double>): ParadoxoShapeKind {
        if (distribution.size < 3) return ParadoxoShapeKind.Regular
        var peaks = 0
        for (i in 1 until distribution.size - 1) {
            val share = distribution[i]
            if (share > distribution[i - 1] && share > distribution[i + 1] && share > 0.08) {
                peaks++
            }
        }
        val peakIndex = distribution.indices.maxBy { distribution[it] }
        val weightedMean = distribution.withIndex().sumOf { (i, share) -> share * i }
        return when {
            peaks >= 2 -> ParadoxoShapeKind.Bimodal
            peakIndex <= 2 -> ParadoxoShapeKind.Strict
            peakIndex >= 8 -> ParadoxoShapeKind.Lenient
            weightedMean in 6.0..7.5 -> ParadoxoShapeKind.Balanced
            else -> ParadoxoShapeKind.Regular
        }
    }

    // Share of students scoring strictly below the bucket `grade` rounds
    // into, as a whole percent. Callers display the inverse ("top X%").
    fun percentile(
        distribution: List<Double>,
        grade: Double,
    ): Int {
        if (distribution.isEmpty()) return 0
        val bucket = grade.roundToInt().coerceIn(0, distribution.size - 1)
        val below = distribution.take(bucket).sum()
        return (below * 100).roundToInt()
    }

    fun consistency(history: List<Double>): Int? {
        if (history.size < 2) return null
        val mean = history.sum() / history.size
        val variance = history.sumOf { (it - mean) * (it - mean) } / history.size
        val score = (1.0 - sqrt(variance) / 2.5) * 100
        return score.roundToInt().coerceIn(0, 100)
    }

    fun approvalPercent(
        approved: Int,
        failed: Int,
        quit: Int,
    ): Int {
        val total = approved + failed + quit
        if (total == 0) return 0
        return (approved * 100.0 / total).roundToInt()
    }
}
