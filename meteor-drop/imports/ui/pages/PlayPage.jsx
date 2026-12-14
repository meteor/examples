import React from 'react';
import { Button } from 'konsta/react';
import { LogIn, Minus, Play, Trophy, UsersRound } from 'lucide-react';
import { MeteorDropArt, Wordmark } from '../art/MeteorDropArt';

export function PlayPage({
  wins,
  draws,
  onPlayCpu,
  onResumeMatch,
  onCreateLiveMatch,
  onJoinLiveMatch,
  primaryActionLabel,
  busyAction,
  roomWaiting,
  controlsDisabled,
  hasBackgroundMatch,
  statusMessage,
}) {
  const unavailable = busyAction !== null || controlsDisabled;
  return (
    <section className="play-home" aria-labelledby="meteor-drop-home-title">
      <header>
        <h1 id="meteor-drop-home-title"><Wordmark /></h1>
        <p className="play-home__tagline">Connect four meteors before your rival.</p>
      </header>

      <MeteorDropArt />

      <div className="play-home__actions" aria-label="Start match">
        <Button
          large
          className="primary-action"
          onClick={hasBackgroundMatch ? onResumeMatch : onPlayCpu}
          disabled={!hasBackgroundMatch && (unavailable || roomWaiting)}
        >
          <Play aria-hidden="true" fill="currentColor" size={22} />
          {primaryActionLabel}
        </Button>
        <div className="live-match-actions">
          <Button
            className="secondary-action"
            onClick={onCreateLiveMatch}
            disabled={unavailable || hasBackgroundMatch}
          >
            <UsersRound aria-hidden="true" size={19} />
            {roomWaiting ? 'Open Live Room' : 'Create Live Match'}
          </Button>
          <Button
            className="secondary-action"
            onClick={onJoinLiveMatch}
            disabled={unavailable || roomWaiting || hasBackgroundMatch}
          >
            <LogIn aria-hidden="true" size={19} />
            Join Live Match
          </Button>
        </div>

        {statusMessage ? (
          <p className="play-home__status" role="status">{statusMessage}</p>
        ) : (
          <div className="play-home__score" aria-label="Match records">
            <Trophy aria-hidden="true" size={17} /> {wins} {wins === 1 ? 'win' : 'wins'}
            <Minus aria-hidden="true" size={16} /> {draws} {draws === 1 ? 'draw' : 'draws'}
          </div>
        )}
      </div>
    </section>
  );
}
