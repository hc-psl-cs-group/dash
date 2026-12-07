/* Deterministic, evidence-calculated manager report presets. */
(function (root) {
  'use strict';

  const INTENSITIES = ['cautious', 'balanced', 'ambitious'];
  const SHAPES = ['few-large', 'many-small', 'pilot'];
  const SCOPES = ['organisation', 'team', 'both'];
  const TEAMS = ['ml', 'sales'];
  const mean = (score, n) => n ? (score / n).toFixed(2) : '—';
  const number = value => Number(value || 0);
  const fmt = value => number(value).toLocaleString('en');

  function sentenceCount(text) {
    const Segmenter = root.Intl?.Segmenter || Intl.Segmenter;
    if (Segmenter) return [...new Segmenter('en', { granularity: 'sentence' }).segment(text)].filter(part => /[.!?…]["'”’)}\]]*$/.test(part.segment.trim())).length;
    return (String(text).match(/[.!?…](?:["'”’)}\]]*)?(?=\s|$)/g) || []).length;
  }

  function normaliseParagraphs(value) {
    const raw = String(value || '').replace(/\r\n?/g, '\n').trim();
    if (!raw) throw new Error('The prepared report is empty.');
    if (/```|^\s*\|.*\|\s*$|^\s*#{1,6}\s|^\s*(?:[-*+•]|\d+[.)])\s|\*\*|__|`/m.test(raw)) {
      throw new Error('The report must use plain paragraphs without headings, tables, lists or Markdown.');
    }
    const paragraphs = raw.split(/\n\s*\n/).map(part => part.replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (paragraphs.length !== 3) throw new Error('The report must keep its three-paragraph format.');
    if (paragraphs.some(paragraph => /^(?:scope|evidence(?: base)?|summary|patterns?|findings|possible discussion approach|questions for the teams|interpretation limit)\s*:/i.test(paragraph))) {
      throw new Error('The report must not add section headings.');
    }
    return paragraphs.join('\n\n');
  }

  function formatPredefinedReport(value) {
    const report = normaliseParagraphs(value);
    const count = sentenceCount(report);
    if (count !== 10) throw new Error(`The prepared report must contain exactly 10 sentences; it contains ${count}.`);
    return report;
  }

  function formatNotesAdaptation(base, value) {
    const report = normaliseParagraphs(value);
    const count = sentenceCount(report);
    if (count < 10 || count > 12) throw new Error(`The adapted report must contain 10–12 sentences; it contains ${count}.`);
    const requiredNumbers = [...new Set(String(base).match(/\b\d+(?:,\d{3})*(?:\.\d+)?%?\b/g) || [])];
    const adaptedNumbers = new Set(report.match(/\b\d+(?:,\d{3})*(?:\.\d+)?%?\b/g) || []);
    const missing = requiredNumbers.filter(token => !adaptedNumbers.has(token));
    if (missing.length) throw new Error('The adaptation changed or omitted one or more figures from the prepared report.');
    return report;
  }

  function preferenceText(preferences, teamNames) {
    const teamKey = preferences.team === 'sales' ? 'sales' : 'ml';
    const team = teamNames[teamKey] || (teamKey === 'sales' ? 'Sales' : 'ML Engineering');
    const intensity = {
      cautious: 'a listening-first discussion before considering change',
      balanced: 'a balanced discussion of practical clarification and options',
      ambitious: 'a broader exploration after teams check the context'
    }[preferences.intensity] || 'a discussion that begins by checking context and exploring options';
    const shape = {
      'few-large': 'a few larger proposals',
      'many-small': 'several smaller proposals',
      pilot: 'one limited, reversible pilot with a review date'
    }[preferences.measureShape] || 'an agreed set of options';
    const scope = preferences.scope === 'team'
      ? `a discussion focused on ${team}`
      : preferences.scope === 'both'
        ? 'a comparison of both teams before deciding on shared or team-specific discussion'
        : 'an organisation-wide conversation that leaves room for local team context';
    return { team, intensity, shape, scope };
  }

  function buildLocalReport(payload) {
    const items = payload?.evidence;
    if (!Array.isArray(items) || items.length !== 30) throw new Error('The prepared report needs all 30 survey items.');

    const topics = new Map();
    const teams = new Map();
    const questions = [];
    let totalScore = 0, totalScored = 0, totalSkipped = 0;

    for (const item of items) {
      if (!Array.isArray(item.teams) || item.teams.length !== 2) throw new Error('Each item needs both team summaries.');
      const perception = [26, 27, 29].includes(Number(item.id));
      const topicName = item.topic === 'Security culture' && perception
        ? item.topic + ' · ' + (Number(item.id) === 29 ? 'Perceived monitoring and detection' : 'Leadership commitment to security')
        : item.topic;
      const topic = topics.get(topicName) || { name: topicName, perception, teams: new Map(), score: 0, scored: 0, skipped: 0 };
      const itemTeams = [];
      for (const result of item.teams) {
        const counts = Array.isArray(result.answersByScore) ? result.answersByScore.slice(0, 4).map(number) : [];
        if (counts.length !== 4) throw new Error('An item is missing its four scored answer counts.');
        const scored = Number.isFinite(Number(result.scored)) ? Number(result.scored) : counts.reduce((sum, value) => sum + value, 0);
        const skipped = number(result.optOuts);
        const score = counts.reduce((sum, value, index) => sum + value * index, 0);
        const team = teams.get(result.team) || { name: result.team, score: 0, scored: 0, skipped: 0 };
        team.score += score; team.scored += scored; team.skipped += skipped; teams.set(result.team, team);
        const topicTeam = topic.teams.get(result.team) || { name: result.team, score: 0, scored: 0, skipped: 0 };
        topicTeam.score += score; topicTeam.scored += scored; topicTeam.skipped += skipped; topic.teams.set(result.team, topicTeam);
        topic.score += score; topic.scored += scored; topic.skipped += skipped;
        totalScore += score; totalScored += scored; totalSkipped += skipped;
        itemTeams.push({ name: result.team, score, scored, skipped, mean: scored ? score / scored : null });
      }
      const gap = itemTeams.every(team => team.mean !== null) ? Math.abs(itemTeams[0].mean - itemTeams[1].mean) : null;
      questions.push({ id: item.id, topic: topicName, teams: itemTeams, gap, perception });
      topics.set(topicName, topic);
    }

    const topicRows = [...topics.values()].map(topic => {
      const values = [...topic.teams.values()];
      const means = values.map(value => value.scored ? value.score / value.scored : null);
      const opportunities = topic.scored + topic.skipped;
      return { ...topic, teamRows: values, gap: means.length > 1 && means.every(value => value !== null) ? Math.abs(means[0] - means[1]) : null, optOutRate: opportunities ? topic.skipped / opportunities : 0, pooledMean: topic.scored ? topic.score / topic.scored : null };
    });
    const byGap = topicRows.filter(row => !row.perception && row.gap !== null).sort((a, b) => b.gap - a.gap);
    const byItemGap = questions.filter(row => !row.perception && row.gap !== null).sort((a, b) => b.gap - a.gap);
    const pooled = [...topicRows].filter(row => !row.perception && row.pooledMean !== null).sort((a, b) => a.pooledMean - b.pooledMean);
    const bySkip = [...topicRows].sort((a, b) => b.optOutRate - a.optOutRate);
    const teamRows = [...teams.values()];
    const preferences = preferenceText(payload.preferences || {}, {
      ml: teamRows[0]?.name,
      sales: teamRows[1]?.name
    });
    const [largest, next] = byGap;
    const lowest = pooled[0], highest = pooled[pooled.length - 1], mostSkipped = bySkip[0], itemGap = byItemGap[0];
    const teamSummary = teamRows.map(team => `${team.name} averages ${mean(team.score, team.scored)} / 3 across ${fmt(team.scored)} scored answers and ${fmt(team.skipped)} opt-outs`).join(', while ');

    const paragraphs = [
      [
        'This manager discussion draft summarizes synthetic demonstration data across all 30 questionnaire items and is not based on participant results.',
        `Across ${fmt(totalScored + totalSkipped)} answer opportunities, ${fmt(totalScored)} responses were scored and ${fmt(totalSkipped)} were opt-outs; the overall mean is ${mean(totalScore, totalScored)} / 3, excluding opt-outs.`,
        `${teamSummary}.`
      ],
      [
        largest ? `The largest topic gap is ${largest.name} at ${largest.gap.toFixed(2)} points (${largest.teamRows[0].name} ${mean(largest.teamRows[0].score, largest.teamRows[0].scored)} / 3 and ${largest.teamRows[1].name} ${mean(largest.teamRows[1].score, largest.teamRows[1].scored)} / 3).` : 'The available topic summaries do not show a calculable team gap.',
        next ? `The next topic gap is ${next.name} at ${next.gap.toFixed(2)} points (${next.teamRows[0].name} ${mean(next.teamRows[0].score, next.teamRows[0].scored)} / 3 and ${next.teamRows[1].name} ${mean(next.teamRows[1].score, next.teamRows[1].scored)} / 3).` : 'No second topic gap can be calculated from the available summaries.',
        lowest && highest ? `Pooled topic means range from ${lowest.name} at ${mean(lowest.score, lowest.scored)} / 3 to ${highest.name} at ${mean(highest.score, highest.scored)} / 3.` : 'Pooled topic means are not available for this view.',
        itemGap ? `The largest item-level difference is item ${itemGap.id} in ${itemGap.topic}, with ${itemGap.teams[0].name} at ${mean(itemGap.teams[0].score, itemGap.teams[0].scored)} / 3 and ${itemGap.teams[1].name} at ${mean(itemGap.teams[1].score, itemGap.teams[1].scored)} / 3.` : 'No item-level difference can be calculated from the available summaries.',
        mostSkipped && totalSkipped ? `${mostSkipped.name} has the highest opt-out share at ${(mostSkipped.optOutRate * 100).toFixed(1)}%; these figures do not show why any answer was skipped.` : 'The available summaries do not show a measurable opt-out share.'
      ],
      [
        `The selected approach is ${preferences.intensity}, using ${preferences.shape} within ${preferences.scope}${payload.preferences?.scope === 'team' ? '' : `; ${preferences.team} is the selected team context for this variant`}.`,
        'Teams can discuss which work context, tools or workload may help explain these patterns and how to review any agreed change; the summaries are descriptive, do not establish causes or statistical significance, and do not select a preferred intervention; leadership and monitoring are separate perception indicators, not a combined culture score.'
      ]
    ];
    return formatPredefinedReport(paragraphs.map(paragraph => paragraph.join(' ')).join('\n\n'));
  }

  function preferenceKey(preferences = {}) {
    const values = [preferences.intensity || 'balanced', preferences.measureShape || 'many-small', preferences.scope || 'organisation', preferences.team || 'ml'];
    if (!INTENSITIES.includes(values[0]) || !SHAPES.includes(values[1]) || !SCOPES.includes(values[2]) || !TEAMS.includes(values[3])) throw new Error('The selected report combination is not supported.');
    return values.join('|');
  }

  function evidenceSignature(evidence) {
    if (!Array.isArray(evidence) || evidence.length !== 30) throw new Error('The prepared report needs all 30 survey items.');
    const summary = evidence.map(item => [item.id, item.topic, item.teams.map(team => [team.team, team.answersByScore, team.scored, team.optOuts])]);
    let hash = 2166136261;
    for (const char of JSON.stringify(summary)) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
    return (hash >>> 0).toString(36);
  }

  function buildReportPresets(payload) {
    const reports = Object.create(null);
    for (const intensity of INTENSITIES) for (const measureShape of SHAPES) for (const scope of SCOPES) for (const team of TEAMS) {
      const preferences = { intensity, measureShape, scope, team };
      reports[preferenceKey(preferences)] = buildLocalReport({ ...payload, preferences });
    }
    if (Object.keys(reports).length !== 54) throw new Error('The report preset set is incomplete.');
    return reports;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = {
    buildLocalReport,
    buildReportPresets,
    evidenceSignature,
    formatPredefinedReport,
    formatNotesAdaptation,
    preferenceKey,
    sentenceCount
  };
  if (root) root.HCPSL_LOCAL_REPORT = {
    build: buildLocalReport,
    buildPresets: buildReportPresets,
    evidenceSignature,
    format: formatPredefinedReport,
    formatNotesAdaptation,
    preferenceKey,
    sentenceCount
  };
})(typeof window !== 'undefined' ? window : globalThis);
