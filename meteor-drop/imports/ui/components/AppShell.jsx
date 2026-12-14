import React from 'react';
import { CircleHelp, Cpu, Gamepad2, Trophy, Volume2, VolumeX } from 'lucide-react';
import { Page, Tabbar, TabbarLink } from 'konsta/react';
import { ConnectionBanner } from './ConnectionBanner';

const NAV_ITEMS = [
  { key: 'play', label: 'Play', icon: Gamepad2 },
  { key: 'records', label: 'Records', icon: Trophy },
  { key: 'system', label: 'System', icon: Cpu },
];

export function AppShell({ view, onNavigate, children, connection, sound, onHelp }) {
  const showNavigation = view !== 'match';
  const online = connection.networkStatus.connected && connection.ddpEnabled && connection.connected;
  const Speaker = sound.enabled ? Volume2 : VolumeX;

  return (
    <Page className="app-shell" data-view={view}>
      <div className="sky" aria-hidden="true" />
      <header className="game-hud">
        <span className={`game-hud__signal${online ? ' is-online' : ''}`}>
          {online ? 'Online' : 'Offline'}
        </span>
        <button type="button" aria-label="Sound effects" aria-pressed={sound.enabled} onClick={sound.toggle}>
          <Speaker aria-hidden="true" size={21} />
        </button>
        <button type="button" aria-label="How to play" onClick={onHelp}>
          <CircleHelp aria-hidden="true" size={21} />
        </button>
      </header>

      <ConnectionBanner
        connected={connection.connected}
        status={connection.status}
        ddpEnabled={connection.ddpEnabled}
        networkStatus={connection.networkStatus}
      />

      <div className="app-shell__layout">
        {showNavigation ? (
          <aside className="app-shell__rail" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected = view === item.key;

              return (
                <button
                  key={item.key}
                  className={`app-shell__rail-link${selected ? ' is-selected' : ''}`}
                  type="button"
                  onClick={() => onNavigate(item.key)}
                  aria-current={selected ? 'page' : undefined}
                >
                  <Icon aria-hidden="true" size={18} strokeWidth={2.25} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </aside>
        ) : null}

        <main className="app-shell__content">{children}</main>
      </div>

      {showNavigation ? (
        <Tabbar className="app-shell__tabbar" bgClassName="tabbar-surface" innerClassName="tabbar-nav" icons labels>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.key;

            return (
              <TabbarLink
                key={item.key}
                active={active}
                label={item.label}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.key)}
                icon={<Icon aria-hidden="true" size={18} strokeWidth={2.25} />}
              />
            );
          })}
        </Tabbar>
      ) : null}
    </Page>
  );
}
