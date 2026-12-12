package dev.forcetower.unes.di

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.unes.appicon.LauncherIconSwitcher
import dev.forcetower.unes.appicon.PackageManagerLauncherIconSwitcher

@Module
@InstallIn(SingletonComponent::class)
internal interface AppIconModule {
    @Binds
    fun bindLauncherIconSwitcher(impl: PackageManagerLauncherIconSwitcher): LauncherIconSwitcher
}
