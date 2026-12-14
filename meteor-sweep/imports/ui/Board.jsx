import React, { useEffect, useRef, useState } from 'react';
import { Flag, MousePointer2, Radar, RotateCcw, X } from 'lucide-react';
import { levels, flag, hidden } from '../game/field.mjs';

function Helmet({ status }) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#11132d" d="M7 1h10v2h3v3h2v4h2v8h-3v2h-3v2H6v-2H3v-2H0v-8h2V6h2V3h3z" />
      <path fill="#a5a9df" d="M7 3h10v2h3v5h2v6h-3v3h-3v2H8v-2H5v-3H2v-6h2V5h3z" />
      <path fill="#fffdf3" d="M7 3h10v2h2v5H5V5h2zm0 14h10v2H7z" />
      <path fill="#222348" d="M7 7h10v1h2v8h-2v1H7v-1H5V8h2z" />
      <path fill="#34446d" d="M7 8h10v1H9v2H6V9h1z" />
      {status === 'lost' ? <path fill="#fd877a" d="M8 10h1v1h1v-1h1v1h-1v1h1v1h-1v-1H9v1H8v-1h1v-1H8zm6 0h1v1h1v-1h1v1h-1v1h1v1h-1v-1h-1v1h-1v-1h1v-1h-1z" /> :
        <path fill={status === 'won' ? '#ffd65e' : '#7bffed'} d="M8 10h2v3H8zm6 0h2v3h-2zm-4 4h4v1h-4z" />}
      <path fill="#ff885c" d="M1 11h2v4H1zm20 0h2v4h-2z" />
    </svg>
  );
}

function Clock({ game }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (game.status !== 'playing') return;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [game.status]);
  const seconds = game.started ? Math.max(0, Math.floor(((game.finished ?? now) - game.started) / 1000)) : 0;
  const display = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
  return (
    <div className="counter time" aria-label="Elapsed time">
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#aebff7" d="M6 0h4v2H6zm1 2h2v1H7zm6 1h2v2h-2zM5 3h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V6h1V4h2z" />
        <path fill="#26234c" d="M5 5h6v1h1v6h-1v1H5v-1H4V6h1z" />
        <path fill="#ffe080" d="M7 6h2v3h2v1H7z" />
      </svg>
      {display}
    </div>
  );
}

function Tile({ value }) {
  if (value === 'rock' || value === 'impact') return <img alt="" src="/meteor.svg" />;
  if (value === 'miss') return <X />;
  if (value === flag) return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#191737" d="M8 2h2v10h2v2H4v-2h4z" />
      <path fill="#ff664c" d="M7 2h2v7H7V8H5V7H3V5h2V4h2z" />
      <path fill="#ffdb75" d="M7 2h2v1H7v2H5V4h2z" />
    </svg>
  );
  return value === hidden || value === 0 ? null : value;
}

export function Board({ game, act, disabled }) {
  const { columns, rocks } = levels[game.level];
  const left = rocks - game.cells.filter(cell => cell === flag).length;
  const [mode, setMode] = useState('reveal');
  const [focus, setFocus] = useState(0);
  const [inspect, setInspect] = useState(false);
  const grid = useRef(null);
  const over = game.finished !== null;
  useEffect(() => {
    if (!over) setInspect(false);
  }, [over]);

  function keyDown(event, index) {
    const offsets = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns };
    if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      if (!event.repeat) act('flag', index);
    }
    if (Object.hasOwn(offsets, event.key)) {
      event.preventDefault();
      grid.current.children[index + offsets[event.key]]?.focus();
    }
  }

  return (
    <>
      <section className="console" aria-label={`${game.level} field`}>
        <div className="instruments">
          <div className="counter" aria-label="Meteors left">
            <img src="/meteor.svg" alt="" />{String(left).padStart(3, '0')}
          </div>
          <button className="helmet" aria-label="Restart round" title="Restart round (R)" disabled={disabled}
            onClick={() => act('restart')}><Helmet status={game.status} /></button>
          <Clock game={game} />
        </div>
        <div className="field" ref={grid} style={{ '--columns': columns }}>
          {game.cells.map((cell, index) => (
            <button key={index} type="button" className="tile" data-cell={cell}
              tabIndex={index === focus ? 0 : -1} disabled={over} aria-disabled={disabled || over}
              aria-label={`Row ${Math.floor(index / columns) + 1}, column ${index % columns + 1}: ${cell || 'clear'}`}
              onFocus={() => setFocus(index)} onKeyDown={event => keyDown(event, index)}
              onClick={() => act(mode, index)}
              onContextMenu={event => {
                event.preventDefault();
                if (!disabled && !over) act('flag', index);
              }}>
              <Tile value={cell} />
            </button>
          ))}
        </div>
        {over && !inspect && (
          <div className="outcome" role="status">
            <strong>{game.status === 'won' ? 'Sector clear!' : 'Meteor impact!'}</strong>
            <div className="actions">
              <button onClick={() => setInspect(true)}>View field</button>
              <button className="primary" disabled={disabled} onClick={() => act('restart')}><RotateCcw /> Play again</button>
            </div>
          </div>
        )}
      </section>
      <div className="tools">
        <button aria-pressed={mode === 'reveal'} onClick={() => setMode('reveal')} title="Left click or Enter">
          <MousePointer2 /> Reveal
        </button>
        <button aria-pressed={mode === 'flag'} onClick={() => setMode('flag')} title="Right click or F">
          <Flag /> Flag
        </button>
        <button className="scan" disabled={disabled || !game.scan || over} title="Reveal one safe tile (S)"
          onClick={() => act('scan')}>
          <Radar /> Scan <b>{game.scan ? 1 : 0}</b>
        </button>
      </div>
    </>
  );
}
