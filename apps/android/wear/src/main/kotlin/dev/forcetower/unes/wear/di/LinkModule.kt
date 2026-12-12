package dev.forcetower.unes.wear.di

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.unes.wear.link.PhoneLink
import dev.forcetower.unes.wear.link.WearablePhoneLink

@Module
@InstallIn(SingletonComponent::class)
internal interface LinkModule {
    @Binds
    fun bindPhoneLink(impl: WearablePhoneLink): PhoneLink
}
