package dev.forcetower.melon.feature.notifications.di

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.feature.notifications.data.repository.NotificationTokenRepositoryImpl
import dev.forcetower.melon.feature.notifications.domain.repository.NotificationTokenRepository

@Module
@InstallIn(SingletonComponent::class)
internal interface NotificationsModule {
    @Binds
    fun bindNotificationTokenRepository(impl: NotificationTokenRepositoryImpl): NotificationTokenRepository
}
