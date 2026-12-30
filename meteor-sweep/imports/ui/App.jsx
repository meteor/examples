import React, { useEffect, useRef, useState } from 'react';
import { CircleHelp, Maximize, Radio, Users, Volume2, VolumeX, X } from 'lucide-react';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { Rooms } from '../api/rooms';
import { levels, newField, move } from '../game/field.mjs';
import { Board } from './Board';
import { paintLandscape } from './landscape';
import { clientVersion, mobile, nativeVersion, runtimeName, playTone, setWindowTitle, toggleFullscreen } from './runtime';

function Landscape() {
  const canvas = useRef(null);
  useEffect(() => {
    const draw = () => paintLandscape(canvas.current);
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, []);
  return <canvas aria-hidden="true" ref={canvas} />;
}

function Panel({ title, close, children }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return (
    <dialog ref={dialog} onCancel={close} aria-label={title}>
      <header><h2>{title}</h2><button aria-label="Close" onClick={close}><X /></button></header>
      {children}
    </dialog>
  );
}

function restore() {
  // sessionStorage survives a webview reload, including Meteor Hot Code Push.
  const saved = sessionStorage.getItem('sweep.session.1');
  return saved ? JSON.parse(saved) : { solo: newField(), code: '' };
}

export function App() {
  const [{ solo, code }, setSession] = useState(restore);
  const [panel, setPanel] = useState('');
  const [version, setVersion] = useState('');
  useEffect(() => {
    nativeVersion().then(setVersion).catch(() => setVersion('Unavailable'));
  }, []);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(() => localStorage.getItem('sweep.sound') !== 'off');
  const connected = useTracker(() => Meteor.status().connected, []);
  const room = useTracker(() => {
    if (!code) return null;
    const subscription = Meteor.subscribe('sweep.room', code);
    return subscription.ready() ? Rooms.findOne(code) ?? null : undefined;
  }, [code]);
  const game = room || solo;
  const blocked = Boolean(code && (!connected || !room || busy));

  useEffect(() => {
    sessionStorage.setItem('sweep.session.1', JSON.stringify({ solo, code }));
  }, [solo, code]);
  useEffect(() => {
    if (code && room === null && connected) {
      setSession({ solo, code: '' });
      setNotice('Room not found. Check the code or create a new room.');
    }
  }, [connected, code, room, solo]);
  useEffect(() => {
    const title = `Meteor Sweep · ${game.level}${code ? ` · ${code}` : ''}`;
    setWindowTitle(title).catch(() => setNotice('Could not update the window title.'));
  }, [game.level, code]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(id);
  }, [notice]);

  async function act(action, index = 0) {
    if (blocked) return;
    if (code) {
      setBusy(true);
      try {
        const ok = await Meteor.applyAsync('sweep.move', [code, room.revision, action, index], {
          noRetry: true, returnServerResultPromise: true,
        });
        if (!ok) setNotice('A teammate moved first. Try again.');
        else if (sound) playTone(action);
      } catch (error) {
        setNotice(error.reason || 'Move interrupted. Check the connection.');
      } finally {
        setBusy(false);
      }
    } else {
      const next = action === 'restart' ? newField(solo.level) : move(solo, action, index);
      if (next === solo) return;
      setSession({ solo: next, code: '' });
      if (sound) playTone(next.finished ? next.status : action);
    }
  }
  useEffect(() => {
    function shortcut(event) {
      if (panel || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() === 'r') void act('restart');
      if (event.key.toLowerCase() === 's') void act('scan');
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });

  function join(value) {
    setNotice('');
    setSession({ solo, code: value });
    setPanel('');
  }
  async function createRoom() {
    setBusy(true);
    try {
      join(await Meteor.callAsync('sweep.create', solo.level));
    } catch (error) {
      setNotice(error.reason || 'Cannot create a room right now.');
    } finally {
      setBusy(false);
    }
  }
  function close() {
    setPanel('');
    setNotice('');
  }

  return (
    <>
      <Landscape />
      <nav aria-label="Game settings">
        <button className="connection" onClick={() => setPanel('System')} title="System and connection">
          <span data-online={connected} />{connected ? 'Online' : 'Offline'}
        </button>
        <div className="actions">
          <button aria-label={sound ? 'Mute sound' : 'Enable sound'} title="Sound" onClick={() => {
            localStorage.setItem('sweep.sound', sound ? 'off' : 'on');
            if (!sound) playTone('reveal');
            setSound(!sound);
          }}>{sound ? <Volume2 /> : <VolumeX />}</button>
          <button aria-label="How to play" title="How to play" onClick={() => setPanel('How to play')}><CircleHelp /></button>
          {!mobile && <button aria-label="Toggle fullscreen" title="Fullscreen"
            onClick={() => toggleFullscreen().catch(() => setNotice('Fullscreen is unavailable in this window.'))}><Maximize /></button>}
        </div>
      </nav>
      <main>
        <h1><img alt="" src="/meteor.svg" />Meteor <span>Sweep</span></h1>
        <div className="play">
          <div className="modes">
            <div className="levels" role="group" aria-label="Difficulty">
              {Object.entries(levels).map(([name, level]) => (
                <button key={name} disabled={Boolean(code)} aria-pressed={game.level === name}
                  title={`${level.columns} × ${level.rows}, ${level.rocks} meteorites`}
                  onClick={() => {
                    if (name !== game.level) setSession({ solo: newField(name), code: '' });
                  }}>{name}</button>
              ))}
            </div>
            <button className="coop" onClick={() => setPanel('Co-op')}><Users />{code || 'Co-op'}</button>
          </div>
          <Board key={code + game.level} game={game} act={act} disabled={blocked} />
          {code && <p className="room-info" role="status"><Radio />{!connected ? 'Reconnecting…' :
            room ? `Co-op · Share code ${code} to play together` : 'Joining room…'}</p>}
        </div>
      </main>
      {notice && !panel && <div className="toast" role="status">{notice}</div>}
      {panel && <Panel title={panel} close={close}>
        {panel === 'How to play' && <>
          <p>Reveal every safe tile without hitting a meteorite. The landing zone is already clear. Your first move starts the clock.</p>
          <p>Each number counts meteorites in the eight surrounding tiles. When you’ve flagged that many, click the number to reveal its other neighbors. A wrong flag can cost the round.</p>
          <p>One <b>Scan</b> per round opens a safe, unmarked tile. If none are available, check your flags.</p>
          <dl>
            <dt>Move</dt><dd>Arrow keys</dd>
            <dt>Reveal</dt><dd>Click or Enter</dd>
            <dt>Flag</dt><dd>Right click or F</dd>
            <dt>Scan</dt><dd>S</dd>
            <dt>Restart</dt><dd>Helmet or R</dd>
          </dl>
          <p>On touchscreens, select Reveal or Flag below the board.</p>
        </>}
        {panel === 'System' && <>
          <dl>
            <dt>Runtime</dt><dd>{runtimeName}</dd>
            {version && <><dt>Native app</dt><dd>{version}</dd></>}
            <dt>DDP</dt><dd>{connected ? 'Connected' : 'Disconnected'}</dd>
            <dt>Web client</dt><dd>{clientVersion}</dd>
            <dt>Session</dt><dd>{code ? `Room ${code}` : 'Solo'}</dd>
          </dl>
          <p>Solo play works offline. Co-op moves sync through Meteor. A web update restores your active round in this window.</p>
        </>}
        {panel === 'Co-op' && (code ? <>
          <p>Share this room code with a teammate on the same server:</p>
          <strong className="code">{code}</strong>
          <p>Anyone with the code can play or restart the round. Rooms expire after 24 hours of inactivity.</p>
          <button className="primary" onClick={() => join('')}>Leave room</button>
        </> : <>
          <p>Start a shared {solo.level.toLowerCase()} field or join a teammate. Your solo round stays here while you play.</p>
          <button className="primary" disabled={!connected || busy} onClick={createRoom}><Users /> Create room</button>
          <form onSubmit={event => {
            event.preventDefault();
            join(event.currentTarget.elements.code.value.toUpperCase());
          }}>
            <label htmlFor="code">Room code</label>
            <div className="actions">
              <input id="code" name="code" required pattern="[a-hj-np-zA-HJ-NP-Z2-9]{6}" maxLength={6}
                title="Six letters or digits, excluding I, O, 0 and 1" autoComplete="off" placeholder="ABC234" />
              <button disabled={!connected || busy}>Join room</button>
            </div>
          </form>
          {!connected && <p>Reconnect to play co-op.</p>}
        </>)}
        {notice && <p role="status">{notice}</p>}
      </Panel>}
    </>
  );
}
