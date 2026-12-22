package dev.forcetower.unes.ui.feature.library

import androidx.paging.PagingData
import androidx.paging.PagingDataEvent
import androidx.paging.PagingDataPresenter
import dev.forcetower.melon.core.analytics.NoOpAnalytics
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.library.domain.model.LibraryFacetGroup
import dev.forcetower.melon.feature.library.domain.model.LibrarySearchPage
import dev.forcetower.melon.feature.library.domain.model.LibrarySearchRequest
import dev.forcetower.melon.feature.library.domain.model.LibrarySearchScope
import dev.forcetower.melon.feature.library.domain.model.LibrarySearchTerm
import dev.forcetower.melon.feature.library.domain.model.LibraryWork
import dev.forcetower.melon.feature.library.domain.usecase.SearchLibraryUseCase
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import io.mockk.unmockkAll
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

// The total only comes back with a page, so it may only be dropped when the
// query changes and a new page is on its way.
@OptIn(ExperimentalCoroutinesApi::class)
internal class LibraryViewModelTest {
    private val searchLibrary = mockk<SearchLibraryUseCase>()

    @BeforeTest
    fun setup() {
        Dispatchers.setMain(StandardTestDispatcher())
        coEvery { searchLibrary(any()) } answers {
            val filtered = firstArg<LibrarySearchRequest>().facets.isNotEmpty()
            Outcome.Ok(page(total = if (filtered) 1 else 3))
        }
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
        Dispatchers.resetMain()
    }

    @Test
    fun clearingFiltersWithNoFacetKeepsTheTotal() =
        runTest {
            val model = model()
            val id = openSearch(model)
            model.onIntent(LibraryIntent.SetOnlyAvailable(id, true))

            model.onIntent(LibraryIntent.ClearFacets(id))
            model.onIntent(LibraryIntent.SetOnlyAvailable(id, false))
            advanceUntilIdle()

            assertEquals(3, model.state.value.sessions[id]?.total)
            coVerify(exactly = 1) { searchLibrary(any()) }
        }

    @Test
    fun choosingTheSortAlreadyInUseKeepsTheTotal() =
        runTest {
            val model = model()
            val id = openSearch(model)

            model.onIntent(LibraryIntent.SetSort(id, model.state.value.sessions.getValue(id).sort))
            advanceUntilIdle()

            assertEquals(3, model.state.value.sessions[id]?.total)
            coVerify(exactly = 1) { searchLibrary(any()) }
        }

    @Test
    fun clearingAFacetDropsTheTotalUntilTheNewPageArrives() =
        runTest {
            val model = model()
            val id = openSearch(model)
            model.onIntent(LibraryIntent.ToggleFacet(id, LibraryFacetGroup.Type, "livro"))
            advanceUntilIdle()
            assertEquals(1, model.state.value.sessions[id]?.total)

            model.onIntent(LibraryIntent.ClearFacets(id))
            assertEquals(null, model.state.value.sessions[id]?.total)
            advanceUntilIdle()

            assertEquals(3, model.state.value.sessions[id]?.total)
            coVerify(exactly = 3) { searchLibrary(any()) }
        }

    private fun TestScope.openSearch(model: LibraryViewModel): Int {
        val id = model.startSearch(listOf(LibrarySearchTerm("cálculo", LibrarySearchScope.All)))
        WorksPresenter().present(model.pagingWorks(id))
        advanceUntilIdle()
        return id
    }

    private fun model() =
        LibraryViewModel(
            getOverview = mockk(),
            searchLibrary = searchLibrary,
            checkAvailability = mockk(),
            clearRecents = mockk(),
            analytics = NoOpAnalytics,
        )

    private fun page(total: Int) =
        LibrarySearchPage(
            works = List(total) { libraryPreviewWork().copy(id = "$it") },
            total = total,
            offset = 0,
            facets = emptyMap(),
        )

    // Pages only load while something presents them; the screen's LazyPagingItems wraps this same class.
    private class WorksPresenter : PagingDataPresenter<LibraryWork>() {
        fun present(works: Flow<PagingData<LibraryWork>>) {
            CoroutineScope(Dispatchers.Main).launch { works.collectLatest(::collectFrom) }
        }

        override suspend fun presentPagingDataEvent(event: PagingDataEvent<LibraryWork>) = Unit
    }
}
