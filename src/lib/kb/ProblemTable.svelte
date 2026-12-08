<script lang="ts">
  import rows from '#lib/data/reports-4471.json';
  import notes from '#lib/data/desk-notes.json';
  import { uniqueById, type Report } from '#lib/kb/causes';
  import { tenantOf } from '#lib/kb/locales';
  import { groupByProblem, mergedInto, type Problem } from '#lib/kb/problems';

  let {
    ticket,
    tickets = {},
    states = {},
  }: { ticket: number; tickets?: Partial<Record<Problem, string>>; states?: Partial<Record<Problem, string>> } = $props();

  const all = rows as Report[];
  const unique = uniqueById(all).length;
  const merged = $derived(mergedInto(all, ticket));
  const groups = $derived(groupByProblem(merged, tenantOf, notes.oneDayMove));
  const list = (m: Record<string, number>) =>
    Object.entries(m)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k} ×${n}`)
      .join(' · ');
  const ticketNo = (url: string) => `#${url.split('/').pop()}`;
</script>

<p class="sum">
  <strong>{merged.length}</strong> reports merged into #{ticket} ·
  <strong>{groups.length}</strong>
  {groups.length === 1 ? 'problem' : 'problems'}
</p>
<p class="how">{all.length} rows in the export · {unique} unique ids, so {all.length - unique} rows were repeats</p>

<table>
  <thead>
    <tr><th>problem</th><th>reports</th><th>tenants</th><th>came in by</th><th>intake tagged</th><th>seen</th><th>ticket</th><th>state</th></tr>
  </thead>
  <tbody>
    {#each groups as g (g.problem)}
      <tr class:open={!tickets[g.problem]}>
        <td><code>{g.problem}</code></td>
        <td>{g.reports.length}{g.filedUnder.length ? '*' : ''}</td>
        <td>{g.tenants.length}</td>
        <td class="small">{list(g.channels)}</td>
        <td class="small">{list(g.taggedAs)}</td>
        <td class="small">{g.firstSeen} → {g.lastSeen}</td>
        <td>
          {#if tickets[g.problem]}<a href={tickets[g.problem]}>{ticketNo(tickets[g.problem]!)}</a>{:else}no ticket yet{/if}
        </td>
        <td class:still={states[g.problem] === 'open'}>{states[g.problem] ?? ''}</td>
      </tr>
    {/each}
  </tbody>
</table>

{#each groups.filter((g) => g.filedUnder.length) as g (g.problem)}
  <p class="note">
    * {g.reports.length} reports the desk read as a <code>{g.problem}</code> (desk-notes.json). The desk counts them where
    they are filed by tenant, under <code>{g.filedUnder.join(', ')}</code>, and they have their own ticket too.
  </p>
{/each}

{#each groups as g (g.problem)}
  <details>
    <summary><code>{g.problem}</code>: {g.reports.length} reports from {g.tenants.join(', ')}</summary>
    <p class="ids">{g.reports.map((r) => r.id).join(' ')}</p>
  </details>
{/each}

<style>
  .sum { font-size: 1.1rem; margin-bottom: 0; }
  .how, .small, .note { color: var(--muted); font-size: 0.85em; }
  .how { margin-top: 0.2rem; }
  .open td { background: var(--warn-bg); }
  .open td:nth-last-child(2) { color: var(--warn); font-weight: 600; }
  .still { color: var(--warn); font-weight: 600; }
  details { margin: 0.4rem 0; font-size: 0.9rem; }
  .ids { font: 0.8rem var(--mono); color: var(--muted); word-spacing: 0.3em; }
</style>
