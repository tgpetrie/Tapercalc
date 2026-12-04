import React from 'react';
import { CrisisSupport, RestPointEntry } from './Safety.jsx';

/**
 * HardDay — one calm page. Nothing to fill in, nothing to decide.
 * The route waits; the people are a tap away.
 */
export default function HardDay({ state, actions, onClose, onRead, onSupport }) {
  return (
    <div className="page hardday">
      <button className="back-link" onClick={onClose}>← back</button>
      <h1>A hard day.</h1>
      <p className="hardday__lede">
        You don’t have to do anything today except get through it. The route will wait for
        you, and it never keeps score. Hard stretches come in waves, and they pass.
      </p>

      <CrisisSupport />
      <p className="hardday__fine">
        If you are in immediate danger, call 911 or your local emergency number.
      </p>
      <RestPointEntry state={state} onSave={actions.addRestPoint} />

      <div className="hardday__more">
        {state.dossier?.groundingKit && <button className="margin-link" type="button" onClick={actions.openGroundingKit}>
          Open my Grounding Kit
        </button>}
        <button className="margin-link" onClick={onRead}>read: when it gets hard →</button>
        <button className="margin-link" onClick={onSupport}>find someone to talk to →</button>
      </div>
      <p className="hardday__fine">
        If you are feeling much worse than usual, or worried about how you’re doing on your
        medication, contact your prescriber or care team.
      </p>
    </div>
  );
}
