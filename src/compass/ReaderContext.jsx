import React, { useId, useState } from 'react';
import { AUTO_STAGE, READER_ROLES, READER_STAGES, readerSummary, routeStage, useReader } from './readerContext.js';

/**
 * "Viewing for: Myself · Active taper — Change". Change opens two hairline rows
 * in place (no dialog): who is reading, and where they are.
 */
export default function ReaderContext({ state, today, className = '' }) {
  const [reader, setReader] = useReader();
  const [open, setOpen] = useState(false);
  const rowsId = useId();
  const fromRoute = READER_STAGES.find(stage => stage.id === routeStage(state, today));
  const pick = (key, value) => setReader({ ...reader, [key]: value });
  return <div className={`reader-context ${className}`.trim()}>
    <p className="reader-context__line">
      <span>Viewing for: <span className="reader-context__summary">{readerSummary(reader, state, today)}</span></span>
      <button className="margin-link" type="button" aria-expanded={open} aria-controls={rowsId}
        onClick={() => setOpen(value => !value)}>
        {open ? 'Done' : 'Change'}
      </button>
    </p>
    <div className="reader-context__rows" id={rowsId} hidden={!open}>
      <div className="reader-context__row" role="group" aria-label="Who is reading">
        <span className="reader-context__label" aria-hidden="true">Who</span>
        <div className="reader-context__choices">
          {READER_ROLES.map(role => <button key={role.id} className="chip" type="button"
            aria-pressed={reader.role === role.id} onClick={() => pick('role', role.id)}>{role.label}</button>)}
        </div>
      </div>
      <div className="reader-context__row" role="group" aria-label="Where you are">
        <span className="reader-context__label" aria-hidden="true">Where</span>
        <div className="reader-context__choices">
          <button className="chip" type="button" aria-pressed={reader.stage === AUTO_STAGE}
            onClick={() => pick('stage', AUTO_STAGE)}>Match my route ({fromRoute.label.toLowerCase()})</button>
          {READER_STAGES.map(stage => <button key={stage.id} className="chip" type="button"
            aria-pressed={reader.stage === stage.id} onClick={() => pick('stage', stage.id)}>{stage.label}</button>)}
        </div>
      </div>
      <p className="reader-context__note">This only changes which pages are listed first. Every guide stays in the Library.</p>
    </div>
  </div>;
}
