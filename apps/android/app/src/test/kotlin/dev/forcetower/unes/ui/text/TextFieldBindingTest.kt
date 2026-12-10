package dev.forcetower.unes.ui.text

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class TextFieldBindingTest {

    @Test
    fun `edits reach the model`() {
        val binding = TextFieldBinding()

        assertTrue(binding.report("a"))
        assertTrue(binding.report("ab"))
    }

    @Test
    fun `a model that caught up with the field is in sync`() {
        val binding = TextFieldBinding()
        binding.report("a")

        assertEquals(ModelChange.InSync, binding.reconcile(model = "a", field = "a"))
    }

    @Test
    fun `a value the field never reported is written back without echoing to the model`() {
        val binding = TextFieldBinding()
        binding.report("query")

        assertEquals(ModelChange.External, binding.reconcile(model = "", field = "query"))
        assertFalse(binding.report(""))
        assertTrue(binding.report("n"))
    }

    @Test
    fun `an earlier report trailing the field waits instead of undoing newer typing`() {
        val binding = TextFieldBinding()
        binding.report("a")
        binding.report("ab")

        assertEquals(ModelChange.Lagging, binding.reconcile(model = "a", field = "ab"))
        assertEquals(ModelChange.InSync, binding.reconcile(model = "ab", field = "ab"))
    }

    @Test
    fun `a trailing value that outlasts the wait is adopted`() {
        val binding = TextFieldBinding()
        binding.report("a")
        binding.report("ab")
        binding.reconcile(model = "a", field = "ab")

        assertTrue(binding.adopt(model = "a", field = "ab"))
        assertFalse(binding.report("a"))
    }

    @Test
    fun `adopting a value the field already shows changes nothing`() {
        val binding = TextFieldBinding()

        assertFalse(binding.adopt(model = "a", field = "a"))
        assertTrue(binding.report("a"))
    }

    @Test
    fun `reports acknowledged by a sync no longer count as trailing`() {
        val binding = TextFieldBinding()
        binding.report("a")
        binding.report("ab")
        binding.reconcile(model = "ab", field = "ab")

        assertEquals(ModelChange.External, binding.reconcile(model = "a", field = "ab"))
    }
}
