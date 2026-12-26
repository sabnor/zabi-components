<script lang="ts">
    import QrCode from "../../../components/atoms/QrCode.svelte";

    /**
     * QR codes for playwright/qr-code.spec.ts: on the page, in a brand block,
     * in a box narrower than the code, in a row that has to shrink, and with
     * values that cannot be drawn.
     */
    const url = "https://example.com/join";
</script>

<svelte:head>
    <title>QrCode lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-6 p-4">
    <h1 class="text-lg font-semibold text-headline">QrCode lab</h1>

    <section class="flex flex-wrap items-start gap-4">
        <QrCode size="sm" value={url} label="Small" data-testid="sm" />
        <QrCode value={url} label="Medium" data-testid="md" />
        <QrCode size="lg" value={url} label="Large" data-testid="lg" />
    </section>

    <section class="on-brand bg-action-primary p-6">
        <QrCode value={url} label="On a brand colour" data-testid="on-brand" />
    </section>

    <section style="width: 9rem" data-testid="narrow-box">
        <QrCode size="lg" value={url} label="In a narrow box" data-testid="narrow" />
    </section>

    <section style="width: 20rem">
        <QrCode value={url} label="As wide as its box" class="w-full" data-testid="wide" />
    </section>

    <section class="flex items-center gap-4" style="width: 18rem">
        <QrCode value={url} label="Beside a text" data-testid="row" />
        <p class="min-w-0 flex-1 text-body">Or go to example.com/join in the browser on your phone.</p>
    </section>

    <section data-testid="nothing">
        <QrCode value="" label="Empty" />
        <QrCode value={"a".repeat(3000)} label="Too long" />
    </section>
</main>
