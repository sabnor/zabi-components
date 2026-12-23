<script lang="ts">
    import { Block, Button, Heading, Text } from "zabi-components";
</script>

<svelte:head><title>Block</title></svelte:head>

<Block as="section" tone="brand" aria-labelledby="offer" data-testid="block-brand">
    <Heading id="offer" level={2} text="Join the club" />
    <Button variant="outline" href="/" text="Join" />
</Block>
<Block tone="tint" data-testid="block-tint">
    <Text>A tint block.</Text>
</Block>
<Block tone="accent" padding="lg" as="aside" aria-label="Note">
    <Text>An accent block.</Text>
</Block>
<Block fill="rebeccapurple" onFill="white" padding="sm">A fill of the app's own.</Block>
