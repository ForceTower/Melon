package dev.forcetower.unes.wear.complications

import android.content.Context
import android.graphics.drawable.Icon
import androidx.annotation.DrawableRes
import androidx.wear.watchface.complications.data.ComplicationText
import androidx.wear.watchface.complications.data.MonochromaticImage
import androidx.wear.watchface.complications.data.PlainComplicationText

internal fun plainText(text: CharSequence): ComplicationText = PlainComplicationText.Builder(text).build()

internal fun Context.monochromaticImage(@DrawableRes icon: Int): MonochromaticImage =
    MonochromaticImage.Builder(Icon.createWithResource(this, icon)).build()
