<script>
	import '@evidence-dev/tailwind/fonts.css';
	import '../app.css';
	import { EvidenceDefaultLayout } from '@evidence-dev/core-components';
	export let data;
</script>

<EvidenceDefaultLayout
	{data}
	title="Herond Browser Dashboard"
	logo="/herond-logo.svg"
	builtWithEvidence={false}
	hideSidebar={true}
	hideBreadcrumbs={true}
>
	<slot slot="content" />
</EvidenceDefaultLayout>
