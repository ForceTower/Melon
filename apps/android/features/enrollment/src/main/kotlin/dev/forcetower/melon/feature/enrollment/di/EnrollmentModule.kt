package dev.forcetower.melon.feature.enrollment.di

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.feature.enrollment.data.repository.EnrollmentRepositoryImpl
import dev.forcetower.melon.feature.enrollment.domain.repository.EnrollmentRepository

@Module
@InstallIn(SingletonComponent::class)
internal interface EnrollmentModule {
    @Binds
    fun bindEnrollmentRepository(impl: EnrollmentRepositoryImpl): EnrollmentRepository
}
