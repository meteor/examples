import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { getAvailableColumns } from '../../api/games/engine';
import { Wordmark } from '../art/MeteorDropArt';
import { MeteorBoard } from './MeteorBoard';

function Player({ marker, label, active }) {
  const coral = marker === 'player';
  return (
    <div className={`match-player${active ? ' is-active' : ''}`} data-marker={marker}>
      <span className={`sprite sprite--${coral ? 'pilot' : 'bot'}`} aria-hidden="true" />
      <div>
        <strong>{label}</strong>
        <small>{coral ? 'Coral stars' : 'Teal gems'}</small>
      </div>
      <span className="meteor-board__meteor" aria-hidden="true" />
    </div>
  );
}

export function MatchStage({ game, playerId, busy, connected, onDrop, onReturnToPlay }) {
  const playerRole = game.players.find((player) => player.id === playerId)?.role;
  const rivalRole = playerRole === 'player' ? 'rival' : 'player';
  const playing = game.status === 'playing';
  const isPlayerTurn = playing && game.turn === playerRole;
  const isCpu = game.players[1]?.type === 'cpu';
  const rival = isCpu ? 'CPU' : 'Rival';
  const actor = game.lastMove?.marker === playerRole ? 'You' : rival;
  const prompt = game.moveCount ? 'Choose a column.' : 'Choose a column to start.';
  let title = isCpu ? 'CPU thinking' : "Rival's turn";
  if (isPlayerTurn) title = 'Your turn';
  if (!playing) title = game.status === 'draw' ? 'Board full' : 'Four connected';

  return (
    <section className="match-stage" aria-labelledby="match-turn-title">
      <Wordmark />
      <header className="match-stage__header" aria-live="polite">
        <h1 id="match-turn-title">{title}</h1>
      </header>
      <div className="match-stage__players" aria-label="Players">
        <Player marker={playerRole} label="You" active={isPlayerTurn} />
        <span className="match-stage__versus">VS</span>
        <Player marker={rivalRole} label={rival} active={playing && !isPlayerTurn} />
      </div>
      <MeteorBoard
        board={game.board}
        winningCells={game.winningCells}
        lastMove={game.lastMove}
        interactive={isPlayerTurn && connected && !busy}
        availableColumns={getAvailableColumns(game)}
        onDrop={onDrop}
      />
      <footer className="match-stage__footer" aria-live="polite">
        <span>
          {game.lastMove
            ? `${actor} dropped in column ${game.lastMove.column + 1}.`
            : isPlayerTurn ? prompt : 'First four connected wins.'}
        </span>
        <strong>{game.moveCount} {game.moveCount === 1 ? 'move' : 'moves'}</strong>
      </footer>
      <button type="button" className="match-stage__return" disabled={!playing} onClick={onReturnToPlay}>
        <ArrowLeft aria-hidden="true" size={18} />
        Return to Play
      </button>
    </section>
  );
}
