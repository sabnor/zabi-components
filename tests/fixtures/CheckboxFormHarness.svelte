<script lang="ts">
    import Checkbox from "../../src/components/atoms/Checkbox.svelte";
</script>

<form data-testid="form">
    <Checkbox name="terms" label="I accept the terms" />
    <Checkbox name="plan" value="pro" label="Pro plan" />
</form>
