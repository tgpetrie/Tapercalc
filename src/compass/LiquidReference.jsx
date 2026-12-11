import React, { useState } from 'react';
import { BottomLine } from './LibraryPrimitives.jsx';
import { SourceAttribution } from './ClinicalGuide.jsx';
import { MeasuringStepsFigure } from './LibraryFigures.jsx';

const products = [
  ['Antidepressants', 'Escitalopram', 'Oral solution', '5 mg / 5 mL', '1 mg/mL', '82d793ee-4039-45fc-ac83-4bd5235f00aa'],
  ['Antidepressants', 'Citalopram', 'Oral solution', '10 mg / 5 mL', '2 mg/mL', '29408d84-7b00-4cee-969c-8095f8083ff5'],
  ['Antidepressants', 'Fluoxetine', 'Oral solution', '20 mg / 5 mL', '4 mg/mL', '180a07fd-1f6a-4617-b8e0-f938c65ba273'],
  ['Antidepressants', 'Sertraline', 'Oral concentrate', '20 mg / 1 mL', '20 mg/mL', '1a58062b-e635-431a-908d-2651c6a4a21c', 'Dilute each dose immediately before taking it, as directed on the label.'],
  ['Antidepressants', 'Paroxetine', 'Oral suspension', '10 mg / 5 mL', '2 mg/mL', '26d37a39-1c53-461c-8834-c67fbffcfe99'],
  ['Benzodiazepines', 'Diazepam', 'Oral solution', '5 mg / 5 mL', '1 mg/mL', 'e435e56f-e6eb-4fe9-9a8f-e11527778fc1', 'A 5 mg/mL concentrate also exists. Check which product was dispensed.'],
  ['Benzodiazepines', 'Lorazepam', 'Oral concentrate', '2 mg / 1 mL', '2 mg/mL', '73bfaeab-94db-48c2-a194-8b173025de78'],
  ['Gabapentinoids', 'Gabapentin', 'Oral solution', '250 mg / 5 mL', '50 mg/mL', 'b86c81d9-9a4a-4847-be18-520e5cc5dc4b'],
];

export default function LiquidReference({ onBack, onLog, onVideos, onMeasuring, sources = [] }) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const filtered = products.filter(([group, name]) =>
    (category === 'All' || group === category) && name.toLowerCase().includes(query.trim().toLowerCase()));
  return <article className="reading" data-measure="wide">
    <button className="back-link" type="button" onClick={onBack}>← Back to Library</button>
    <h2>Liquid &amp; Micro-Tapering Formulations</h2>
    <p>Start with your regular pharmacy. Ask whether it can order a manufactured oral liquid for your medicine and what it would cost with or without insurance. Availability and coverage vary by product and plan.</p>
    <h3>U.S. commercial liquid examples</h3>
    <label className="welcome__field">Find a medication<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <div className="draft-pills" role="group" aria-label="Medication class filter">
      {['All', ...new Set(products.map(([group]) => group))].map(group => <button className="chip" key={group} type="button"
        aria-pressed={group === category} onClick={() => setCategory(group)}>{group}</button>)}
    </div>
    <table className="summary__table liquid-table">
      <thead><tr><th scope="col">Medicine &amp; formulation</th><th scope="col">Label strength</th><th scope="col">Concentration</th></tr></thead>
      <tbody>{filtered.map(([, name, form, strength, concentration, , note]) => <tr key={name}>
        <th scope="row">{name}<small>{form}{note && ` · ${note}`}</small></th>
        <td className="num">{strength}</td><td className="num">{concentration}</td>
      </tr>)}</tbody>
    </table>
    {!filtered.length && <p role="status">No matching examples. Ask a pharmacist about your specific product.</p>}
    <h3>When to ask about compounding</h3>
    <p>If a commercial product cannot meet your clinical needs, ask your prescriber and a licensed compounding pharmacy about a patient-specific prescription. Compounded drugs are not FDA-approved. Confirm concentration, beyond-use date, storage, refills, cost, and what the supplied syringe can measure reliably.</p>
    <h3>What microtapering means</h3>
    <p>Microtapering spreads reductions into very small steps. A 2026 evidence review found no controlled trials of benzodiazepine microtapering in the studies it examined. Ask your care team what they can monitor and what doses your pharmacist can supply and measure reliably.</p>
    <MeasuringStepsFigure />
    <h3>Bring the bottle and syringe to the pharmacy</h3>
    <p>Ask the pharmacist to confirm the concentration in mg/mL, the prescribed dose in mg, and where it lands in mL on the supplied oral syringe. Have them show you the correct plunger edge and demonstrate it back. Confirm whether to shake or dilute your product. Recheck the markings if the concentration or device changes.</p>
    <BottomLine label="Use your pharmacist’s instructions">Use the label and pharmacist’s instructions for your bottle. Ask before crushing tablets, opening capsules, or mixing medication into liquid at home.</BottomLine>
    <div className="settings__actions">
      <button className="door" type="button" onClick={onLog}>Preview the measurement log</button>
      <button className="door" type="button" onClick={onVideos}>Watch oral-syringe measurement</button>
      {onMeasuring && <button className="door" type="button" onClick={onMeasuring}>Measuring liquids &amp; splitting tablets</button>}
    </div>
    <SourceAttribution links={[
      ['FDA questions and answers on compounding', 'https://www.fda.gov/drugs/human-drug-compounding/compounding-and-fda-questions-and-answers'],
      ...sources,
      ...filtered.map(([, name, , , , label]) => [`${name} label (DailyMed)`, `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${label}`]),
    ]} />
  </article>;
}
