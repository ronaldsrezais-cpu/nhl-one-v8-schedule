"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";

type Predictor = "Kristaps" | "Ronalds";
type Outcome = "" | "Away" | "Home" | "OT";
type Conference = "West" | "East" | "Final";
type Round = "First Round" | "Second Round" | "Conference Final" | "Stanley Cup Final";

type DailyGame = {
  id: string;
  date: string;
  awayTeam: string;
  homeTeam: string;
  actualOutcome: Outcome;
  actualBestPlayer: string;
  predictions: Record<Predictor, { outcome: Outcome; bestPlayer: string }>;
};

type Series = {
  id: string;
  conference: Conference;
  round: Round;
  slot: number;
  teamA: string;
  teamB: string;
  actualWinner: string;
  actualGames: string;
  predictions: Record<Predictor, { winner: string; games: string }>;
};

type AppState = {
  dailyGames: DailyGame[];
  series: Series[];
  newGame: { date: string; awayTeam: string; homeTeam: string };
  selectedDate: string;
};

const PREDICTORS: Predictor[] = ["Kristaps", "Ronalds"];
const STORAGE_KEY = "nhl-one-v8-schedule";
const emptyDaily = { outcome: "" as Outcome, bestPlayer: "" };
const emptySeriesPick = { winner: "", games: "" };

function id() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID().slice(0, 8);
  return Math.random().toString(36).slice(2, 10);
}

function makeSeries(idValue: string, conference: Conference, round: Round, slot: number, teamA: string, teamB: string): Series {
  return {
    id: idValue,
    conference,
    round,
    slot,
    teamA,
    teamB,
    actualWinner: "",
    actualGames: "",
    predictions: {
      Kristaps: { ...emptySeriesPick },
      Ronalds: { ...emptySeriesPick }
    }
  };
}

const initialDailyGames: DailyGame[] = [
  {
    id: "demo-daily-1",
    date: "2026-04-18",
    awayTeam: "Colorado Avalanche",
    homeTeam: "Dallas Stars",
    actualOutcome: "Away",
    actualBestPlayer: "Nathan MacKinnon",
    predictions: {
      Kristaps: { outcome: "Away", bestPlayer: "Nathan MacKinnon" },
      Ronalds: { outcome: "OT", bestPlayer: "Mikko Rantanen" }
    }
  },
  {
    id: "demo-daily-2",
    date: "2026-04-19",
    awayTeam: "Toronto Maple Leafs",
    homeTeam: "Florida Panthers",
    actualOutcome: "Home",
    actualBestPlayer: "Matthew Tkachuk",
    predictions: {
      Kristaps: { outcome: "Home", bestPlayer: "Auston Matthews" },
      Ronalds: { outcome: "Home", bestPlayer: "Matthew Tkachuk" }
    }
  }
];

const initialSeries: Series[] = [
  makeSeries("west-r1-1", "West", "First Round", 1, "West Seed 1", "West Wild Card 2"),
  makeSeries("west-r1-2", "West", "First Round", 2, "West Seed 2", "West Wild Card 1"),
  makeSeries("west-r1-3", "West", "First Round", 3, "West Seed 3", "West Seed 6"),
  makeSeries("west-r1-4", "West", "First Round", 4, "West Seed 4", "West Seed 5"),
  makeSeries("west-r2-1", "West", "Second Round", 1, "West First Round Winner 1", "West First Round Winner 2"),
  makeSeries("west-r2-2", "West", "Second Round", 2, "West First Round Winner 3", "West First Round Winner 4"),
  makeSeries("west-final", "West", "Conference Final", 1, "West Second Round Winner 1", "West Second Round Winner 2"),
  makeSeries("east-r1-1", "East", "First Round", 1, "East Seed 1", "East Wild Card 2"),
  makeSeries("east-r1-2", "East", "First Round", 2, "East Seed 2", "East Wild Card 1"),
  makeSeries("east-r1-3", "East", "First Round", 3, "East Seed 3", "East Seed 6"),
  makeSeries("east-r1-4", "East", "First Round", 4, "East Seed 4", "East Seed 5"),
  makeSeries("east-r2-1", "East", "Second Round", 1, "East First Round Winner 1", "East First Round Winner 2"),
  makeSeries("east-r2-2", "East", "Second Round", 2, "East First Round Winner 3", "East First Round Winner 4"),
  makeSeries("east-final", "East", "Conference Final", 1, "East Second Round Winner 1", "East Second Round Winner 2"),
  makeSeries("cup-final", "Final", "Stanley Cup Final", 1, "Western Conference Champion", "Eastern Conference Champion")
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function prettyDate(value: string) {
  if (!value) return "No date";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function isToday(value: string) {
  return value === todayIso();
}

function defaultState(): AppState {
  return {
    dailyGames: initialDailyGames,
    series: initialSeries,
    newGame: { date: "", awayTeam: "", homeTeam: "" },
    selectedDate: todayIso()
  };
}

function normalizeOutcome(value: any): Outcome {
  return value === "Away" || value === "Home" || value === "OT" ? value : "";
}

function normalizeDailyGame(game: any): DailyGame {
  return {
    id: String(game?.id || id()),
    date: String(game?.date || ""),
    awayTeam: String(game?.awayTeam || "Away Team"),
    homeTeam: String(game?.homeTeam || "Home Team"),
    actualOutcome: normalizeOutcome(game?.actualOutcome ?? game?.actualWinner),
    actualBestPlayer: String(game?.actualBestPlayer || ""),
    predictions: {
      Kristaps: {
        outcome: normalizeOutcome(game?.predictions?.Kristaps?.outcome ?? game?.predictions?.Kristaps?.winner),
        bestPlayer: String(game?.predictions?.Kristaps?.bestPlayer || "")
      },
      Ronalds: {
        outcome: normalizeOutcome(game?.predictions?.Ronalds?.outcome ?? game?.predictions?.Ronalds?.winner),
        bestPlayer: String(game?.predictions?.Ronalds?.bestPlayer || "")
      }
    }
  };
}

function normalizeSeries(series: any): Series {
  return {
    id: String(series?.id || id()),
    conference: series?.conference === "East" || series?.conference === "Final" ? series.conference : "West",
    round: ["First Round", "Second Round", "Conference Final", "Stanley Cup Final"].includes(series?.round) ? series.round : "First Round",
    slot: Number(series?.slot || 1),
    teamA: String(series?.teamA || "Team A"),
    teamB: String(series?.teamB || "Team B"),
    actualWinner: String(series?.actualWinner || ""),
    actualGames: String(series?.actualGames || ""),
    predictions: {
      Kristaps: {
        winner: String(series?.predictions?.Kristaps?.winner || ""),
        games: String(series?.predictions?.Kristaps?.games || "")
      },
      Ronalds: {
        winner: String(series?.predictions?.Ronalds?.winner || ""),
        games: String(series?.predictions?.Ronalds?.games || "")
      }
    }
  };
}

function normalizeState(raw: any): AppState {
  const fresh = defaultState();
  if (!raw || typeof raw !== "object") return fresh;
  return {
    dailyGames: Array.isArray(raw.dailyGames) ? raw.dailyGames.map(normalizeDailyGame) : fresh.dailyGames,
    series: Array.isArray(raw.series) ? raw.series.map(normalizeSeries) : fresh.series,
    newGame: {
      date: String(raw.newGame?.date || ""),
      awayTeam: String(raw.newGame?.awayTeam || ""),
      homeTeam: String(raw.newGame?.homeTeam || "")
    },
    selectedDate: String(raw.selectedDate || todayIso())
  };
}

function loadState(): AppState {
  if (typeof window === "undefined") return defaultState();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? normalizeState(JSON.parse(saved)) : defaultState();
  } catch {
    return defaultState();
  }
}

function outcomeLabel(game: DailyGame, outcome: Outcome) {
  if (outcome === "Away") return `${game.awayTeam} win`;
  if (outcome === "Home") return `${game.homeTeam} win`;
  if (outcome === "OT") return "Game goes to overtime";
  return "Not set";
}

function seriesTeams(series: Series) {
  return [series.teamA, series.teamB].map((team) => team.trim()).filter(Boolean);
}

function dailyPoints(game: DailyGame, predictor: Predictor) {
  const pick = game.predictions[predictor];
  let points = 0;
  if (game.actualOutcome && pick.outcome === game.actualOutcome) points += 1;
  if (game.actualBestPlayer.trim() && pick.bestPlayer.trim() && game.actualBestPlayer.trim().toLowerCase() === pick.bestPlayer.trim().toLowerCase()) points += 1;
  return points;
}

function dailyBreakdown(game: DailyGame, predictor: Predictor) {
  const pick = game.predictions[predictor];
  const outcome = game.actualOutcome && pick.outcome === game.actualOutcome ? 1 : 0;
  const player = game.actualBestPlayer.trim() && pick.bestPlayer.trim() && game.actualBestPlayer.trim().toLowerCase() === pick.bestPlayer.trim().toLowerCase() ? 1 : 0;
  return { outcome, player, total: outcome + player };
}

function seriesPoints(series: Series, predictor: Predictor) {
  const pick = series.predictions[predictor];
  let points = 0;
  if (series.actualWinner && pick.winner && series.actualWinner === pick.winner) points += 2;
  if (series.actualGames && pick.games && series.actualGames === pick.games) points += 1;
  return points;
}

function seriesBreakdown(series: Series, predictor: Predictor) {
  const pick = series.predictions[predictor];
  const winner = series.actualWinner && pick.winner && series.actualWinner === pick.winner ? 2 : 0;
  const games = series.actualGames && pick.games && series.actualGames === pick.games ? 1 : 0;
  return { winner, games, total: winner + games };
}

function byRound(series: Series[], conference: Conference, round: Round) {
  return series.filter((s) => s.conference === conference && s.round === round).sort((a, b) => a.slot - b.slot);
}

export default function HockeyPredictionLeague() {
  const [state, setState] = useState<AppState>(loadState);
  const [message, setMessage] = useState("Ready. Add daily games, edit playoff teams, and everything saves in this browser.");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const totals = useMemo(() => {
    return PREDICTORS.map((predictor) => {
      const daily = state.dailyGames.reduce((sum, game) => sum + dailyPoints(game, predictor), 0);
      const bracket = state.series.reduce((sum, series) => sum + seriesPoints(series, predictor), 0);
      return { predictor, daily, bracket, total: daily + bracket };
    });
  }, [state.dailyGames, state.series]);

  const leader = totals[0].total === totals[1].total ? "Tied" : totals[0].total > totals[1].total ? totals[0].predictor : totals[1].predictor;

  const dates = useMemo(() => {
    const unique = Array.from(new Set([todayIso(), ...state.dailyGames.map((game) => game.date).filter(Boolean)]));
    return unique.sort((a, b) => a.localeCompare(b));
  }, [state.dailyGames]);

  const selectedDateGames = useMemo(() => {
    return state.dailyGames
      .filter((game) => game.date === state.selectedDate)
      .sort((a, b) => a.awayTeam.localeCompare(b.awayTeam));
  }, [state.dailyGames, state.selectedDate]);

  const upcomingGames = useMemo(() => {
    const today = todayIso();
    return [...state.dailyGames]
      .filter((game) => game.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);
  }, [state.dailyGames]);

  function setNewGame(field: keyof AppState["newGame"], value: string) {
    setState((current) => ({ ...current, newGame: { ...current.newGame, [field]: value } }));
  }

  function addDailyGame(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const date = state.newGame.date.trim();
    const awayTeam = state.newGame.awayTeam.trim();
    const homeTeam = state.newGame.homeTeam.trim();

    if (!date || !awayTeam || !homeTeam) {
      setMessage("Please add date, away team and home team first.");
      return;
    }

    const newGame: DailyGame = {
      id: id(),
      date,
      awayTeam,
      homeTeam,
      actualOutcome: "",
      actualBestPlayer: "",
      predictions: {
        Kristaps: { ...emptyDaily },
        Ronalds: { ...emptyDaily }
      }
    };

    setState((current) => ({
      ...current,
      dailyGames: [newGame, ...current.dailyGames],
      newGame: { date: "", awayTeam: "", homeTeam: "" },
      selectedDate: date
    }));
    setMessage(`Added ${awayTeam} at ${homeTeam}.`);
  }

  function updateDailyGame(gameId: string, updater: (game: DailyGame) => DailyGame) {
    setState((current) => ({
      ...current,
      dailyGames: current.dailyGames.map((game) => (game.id === gameId ? updater(game) : game))
    }));
  }

  function removeDailyGame(gameId: string) {
    setState((current) => ({ ...current, dailyGames: current.dailyGames.filter((game) => game.id !== gameId) }));
    setMessage("Daily game removed.");
  }

  function updateSeries(seriesId: string, updater: (series: Series) => Series) {
    setState((current) => ({
      ...current,
      series: current.series.map((series) => (series.id === seriesId ? updater(series) : series))
    }));
  }

  function resetDemo() {
    const fresh = defaultState();
    setState(fresh);
    setMessage("Demo data restored.");
  }

  function clearAll() {
    setState({ dailyGames: [], series: initialSeries, newGame: { date: "", awayTeam: "", homeTeam: "" }, selectedDate: todayIso() });
    setMessage("Daily games cleared. Bracket placeholders restored.");
  }

  return (
    <main className="shell" id="dashboard">
      <aside className="sidebar">
        <div className="brand"><span className="nhlBadge">NHL</span><div><strong>NHL One</strong><small>Prediction league</small></div></div>
        <nav>
          <a href="#dashboard">Dashboard</a>
          <a href="#daily">Daily Predictions</a>
          <a href="#bracket-setup">Bracket Setup</a>
          <a href="#bracket">Playoff Bracket</a>
          <a href="#standings">Standings</a>
          <a href="#rules">Rules</a>
        </nav>
        <div className="upcomingCard"><small>Upcoming games</small>{upcomingGames.length === 0 ? <p>No upcoming games added.</p> : upcomingGames.map((game) => <a key={game.id} href="#daily" onClick={() => setState((current) => ({ ...current, selectedDate: game.date }))}><b>{prettyDate(game.date)}</b><span>{game.awayTeam} at {game.homeTeam}</span></a>)}</div>
        <div className="statusCard"><small>Current leader</small><strong>{leader}</strong><p>{message}</p></div>
      </aside>

      <section className="content">
        <header className="hero">
          <div><p className="eyebrow">Kristaps vs Ronalds</p><h1>Hockey Prediction League</h1><p className="heroText">Daily predictions, best player picks, overtime picks and a full editable playoff bracket with series winner and games scoring.</p></div>
          <div className="heroActions"><button type="button" className="secondaryButton" onClick={resetDemo}>Restore demo</button><button type="button" className="ghostButton" onClick={clearAll}>Clear daily games</button></div>
        </header>

        <section className="scoreGrid" aria-label="Scoreboard">
          {totals.map((item) => <article className="scoreCard" key={item.predictor}><span>{item.predictor}</span><strong>{item.total}</strong><p>Daily: {item.daily} · Bracket: {item.bracket}</p></article>)}
          <article className="scoreCard leader"><span>Leader</span><strong>{leader}</strong><p>Scores update automatically</p></article>
        </section>

        <section className="panel" id="daily">
          <div className="sectionHeader"><div><p className="eyebrow">Daily predictions</p><h2>Add and score daily games</h2><p className="muted">Switch between dates like an NHL scores page. Today’s games are highlighted automatically.</p></div></div>
          <form className="addGameForm" onSubmit={addDailyGame}>
            <label>Date<input type="date" value={state.newGame.date} onChange={(e) => setNewGame("date", e.target.value)} /></label>
            <label>Away team full name<input value={state.newGame.awayTeam} placeholder="e.g. Edmonton Oilers" onChange={(e) => setNewGame("awayTeam", e.target.value)} /></label>
            <label>Home team full name<input value={state.newGame.homeTeam} placeholder="e.g. Florida Panthers" onChange={(e) => setNewGame("homeTeam", e.target.value)} /></label>
            <button className="primaryButton" type="submit" onClick={() => setMessage("Adding daily game...")}>+ Add daily game</button>
          </form>

          <div className="dateSwitcher" aria-label="Daily game dates">
            {dates.map((date) => {
              const count = state.dailyGames.filter((game) => game.date === date).length;
              return (
                <button key={date} type="button" className={date === state.selectedDate ? "active" : ""} onClick={() => setState((current) => ({ ...current, selectedDate: date }))}>
                  <span>{isToday(date) ? "Today" : prettyDate(date)}</span>
                  <small>{count} game{count === 1 ? "" : "s"}</small>
                </button>
              );
            })}
          </div>

          <div className="dailyGrid">
            {selectedDateGames.length === 0 ? <p className="emptyState">No games entered for {isToday(state.selectedDate) ? "today" : prettyDate(state.selectedDate)}. Add a game above and it will appear on this date.</p> : selectedDateGames.map((game) => <DailyGameCard key={game.id} game={game} updateDailyGame={updateDailyGame} removeDailyGame={removeDailyGame} />)}
          </div>
        </section>

        <section className="panel" id="bracket-setup">
          <div className="sectionHeader"><div><p className="eyebrow">Playoff bracket setup</p><h2>Edit teams before playoffs start</h2><p className="muted">Use placeholders now, then replace them with full NHL team names when playoff teams are confirmed.</p></div></div>
          <BracketSetupTable series={state.series} updateSeries={updateSeries} />
        </section>

        <section className="panel bracketPanel" id="bracket">
          <div className="sectionHeader bracketHeader">
            <div><p className="eyebrow">Playoff bracket</p><h2>Connected bracket predictions</h2><p className="muted">The bracket is wide by design so cards do not overlap and full team names stay visible. Scroll sideways on smaller screens.</p></div>
          </div>
          <CleanBracket series={state.series} updateSeries={updateSeries} />
        </section>

        <section className="panel" id="standings">
          <div className="sectionHeader"><div><p className="eyebrow">Standings</p><h2>Points breakdown</h2></div></div>
          <Standings totals={totals} dailyGames={state.dailyGames} series={state.series} />
        </section>

        <section className="panel" id="rules">
          <div className="sectionHeader"><div><p className="eyebrow">Rules</p><h2>Scoring system</h2></div></div>
          <div className="rulesGrid">
            <div><strong>Daily game outcome</strong><span>1 point</span><small>Away win, home win or overtime</small></div>
            <div><strong>Best player in daily game</strong><span>1 point</span><small>Exact player name match</small></div>
            <div><strong>Playoff series winner</strong><span>2 points</span><small>Correct advancing team</small></div>
            <div><strong>Correct number of games</strong><span>1 point</span><small>4, 5, 6 or 7 games</small></div>
          </div>
        </section>
      </section>
    </main>
  );
}

function DailyGameCard({ game, updateDailyGame, removeDailyGame }: { game: DailyGame; updateDailyGame: (id: string, updater: (game: DailyGame) => DailyGame) => void; removeDailyGame: (id: string) => void }) {
  return (
    <article className={`dailyCard ${isToday(game.date) ? "todayGame" : ""}`}>
      <div className="dailyTop">
        <div><span className="dateBadge">{isToday(game.date) ? "Today" : prettyDate(game.date)}</span><h3>{game.awayTeam} <em>at</em> {game.homeTeam}</h3></div>
        <button type="button" className="dangerButton" onClick={() => removeDailyGame(game.id)}>Remove</button>
      </div>

      <div className="gameEditBox">
        <label>Date<input type="date" value={game.date} onChange={(e) => updateDailyGame(game.id, (current) => ({ ...current, date: e.target.value }))} /></label>
        <label>Away team<input value={game.awayTeam} onChange={(e) => updateDailyGame(game.id, (current) => ({ ...current, awayTeam: e.target.value }))} /></label>
        <label>Home team<input value={game.homeTeam} onChange={(e) => updateDailyGame(game.id, (current) => ({ ...current, homeTeam: e.target.value }))} /></label>
      </div>

      <div className="actualBox">
        <label>Actual game outcome<select value={game.actualOutcome} onChange={(e) => updateDailyGame(game.id, (current) => ({ ...current, actualOutcome: e.target.value as Outcome }))}><option value="">Not set</option><option value="Away">{game.awayTeam} win</option><option value="Home">{game.homeTeam} win</option><option value="OT">Game goes to overtime</option></select></label>
        <label>Actual best player<input value={game.actualBestPlayer} placeholder="Full player name" onChange={(e) => updateDailyGame(game.id, (current) => ({ ...current, actualBestPlayer: e.target.value }))} /></label>
      </div>

      <div className="predictionRows">
        {PREDICTORS.map((predictor) => {
          const pick = game.predictions[predictor];
          const points = dailyBreakdown(game, predictor);
          return (
            <div className="predictionRow" key={predictor}>
              <strong>{predictor}</strong>
              <label>Outcome prediction<select value={pick.outcome} onChange={(e) => updateDailyGame(game.id, (current) => ({ ...current, predictions: { ...current.predictions, [predictor]: { ...current.predictions[predictor], outcome: e.target.value as Outcome } } }))}><option value="">Choose</option><option value="Away">{game.awayTeam} win</option><option value="Home">{game.homeTeam} win</option><option value="OT">Game goes to overtime</option></select></label>
              <label>Best player prediction<input value={pick.bestPlayer} placeholder="Full player name" onChange={(e) => updateDailyGame(game.id, (current) => ({ ...current, predictions: { ...current.predictions, [predictor]: { ...current.predictions[predictor], bestPlayer: e.target.value } } }))} /></label>
              <div className="points"><b>{points.total}</b><span>{points.outcome} outcome · {points.player} player</span></div>
            </div>
          );
        })}
      </div>

      <p className="summary">Actual: <strong>{outcomeLabel(game, game.actualOutcome)}</strong>{game.actualBestPlayer ? <> · Best player: <strong>{game.actualBestPlayer}</strong></> : null}</p>
    </article>
  );
}

function BracketSetupTable({ series, updateSeries }: { series: Series[]; updateSeries: (id: string, updater: (series: Series) => Series) => void }) {
  const setupSeries = [...series].sort((a, b) => `${a.conference}-${a.round}-${a.slot}`.localeCompare(`${b.conference}-${b.round}-${b.slot}`));
  return (
    <div className="setupTableWrap">
      <table className="setupTable">
        <thead><tr><th>Section</th><th>Series</th><th>Team 1 / seed</th><th>Team 2 / seed</th></tr></thead>
        <tbody>
          {setupSeries.map((item) => (
            <tr key={item.id}>
              <td>{item.conference}</td>
              <td>{item.round} {item.slot}</td>
              <td><input value={item.teamA} onChange={(e) => updateSeries(item.id, (current) => ({ ...current, teamA: e.target.value }))} /></td>
              <td><input value={item.teamB} onChange={(e) => updateSeries(item.id, (current) => ({ ...current, teamB: e.target.value }))} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CleanBracket({ series, updateSeries }: { series: Series[]; updateSeries: (id: string, updater: (series: Series) => Series) => void }) {
  const west1 = byRound(series, "West", "First Round");
  const west2 = byRound(series, "West", "Second Round");
  const westFinal = byRound(series, "West", "Conference Final");
  const cup = byRound(series, "Final", "Stanley Cup Final");
  const eastFinal = byRound(series, "East", "Conference Final");
  const east2 = byRound(series, "East", "Second Round");
  const east1 = byRound(series, "East", "First Round");

  return (
    <div className="bracketScroll">
      <div className="bracketCanvas connected">
        <BracketColumn title="West First Round" items={west1} updateSeries={updateSeries} />
        <BracketColumn title="West Second Round" items={west2} updateSeries={updateSeries} level="round2" />
        <BracketColumn title="West Final" items={westFinal} updateSeries={updateSeries} level="final" />
        <BracketColumn title="Stanley Cup Final" items={cup} updateSeries={updateSeries} level="cup" />
        <BracketColumn title="East Final" items={eastFinal} updateSeries={updateSeries} level="final" />
        <BracketColumn title="East Second Round" items={east2} updateSeries={updateSeries} level="round2" />
        <BracketColumn title="East First Round" items={east1} updateSeries={updateSeries} />
      </div>
    </div>
  );
}

function BracketColumn({ title, items, updateSeries, level }: { title: string; items: Series[]; updateSeries: (id: string, updater: (series: Series) => Series) => void; level?: "round2" | "final" | "cup" }) {
  return <div className={`bracketColumn ${level || "round1"}`}><h3>{title}</h3>{items.map((item) => <SeriesCard key={item.id} item={item} updateSeries={updateSeries} />)}</div>;
}

function SeriesCard({ item, updateSeries }: { item: Series; updateSeries: (id: string, updater: (series: Series) => Series) => void }) {
  const teams = seriesTeams(item);
  return (
    <article className="seriesCard">
      <div className="seriesTeams">
        <input value={item.teamA} aria-label="Team one" onChange={(e) => updateSeries(item.id, (current) => ({ ...current, teamA: e.target.value }))} />
        <input value={item.teamB} aria-label="Team two" onChange={(e) => updateSeries(item.id, (current) => ({ ...current, teamB: e.target.value }))} />
      </div>

      <div className="seriesActual">
        <label>Actual winner<select value={item.actualWinner} onChange={(e) => updateSeries(item.id, (current) => ({ ...current, actualWinner: e.target.value }))}><option value="">Not set</option>{teams.map((team) => <option key={team} value={team}>{team}</option>)}</select></label>
        <label>Games<select value={item.actualGames} onChange={(e) => updateSeries(item.id, (current) => ({ ...current, actualGames: e.target.value }))}><option value="">-</option>{[4, 5, 6, 7].map((n) => <option key={n} value={String(n)}>{n}</option>)}</select></label>
      </div>

      <div className="predictorPicks">
        {PREDICTORS.map((predictor) => {
          const pick = item.predictions[predictor];
          const points = seriesBreakdown(item, predictor);
          return (
            <div className="bracketPick" key={predictor}>
              <strong>{predictor}</strong>
              <label>Winner<select value={pick.winner} onChange={(e) => updateSeries(item.id, (current) => ({ ...current, predictions: { ...current.predictions, [predictor]: { ...current.predictions[predictor], winner: e.target.value } } }))}><option value="">Choose</option>{teams.map((team) => <option key={team} value={team}>{team}</option>)}</select></label>
              <label>Games<select value={pick.games} onChange={(e) => updateSeries(item.id, (current) => ({ ...current, predictions: { ...current.predictions, [predictor]: { ...current.predictions[predictor], games: e.target.value } } }))}><option value="">-</option>{[4, 5, 6, 7].map((n) => <option key={n} value={String(n)}>{n}</option>)}</select></label>
              <span className="miniPoints">{points.total}/3</span>
            </div>
          );
        })}
      </div>
    </article>
  );
}

function Standings({ totals, dailyGames, series }: { totals: { predictor: Predictor; daily: number; bracket: number; total: number }[]; dailyGames: DailyGame[]; series: Series[] }) {
  return (
    <div className="standingsGrid">
      {totals.map((item) => (
        <article className="standingCard" key={item.predictor}>
          <h3>{item.predictor}</h3>
          <strong>{item.total} pts</strong>
          <p>Daily predictions: {item.daily} pts</p>
          <p>Playoff bracket: {item.bracket} pts</p>
        </article>
      ))}
      <article className="standingCard details"><h3>Game count</h3><strong>{dailyGames.length}</strong><p>Daily games entered</p><p>{series.length} playoff series in bracket</p></article>
    </div>
  );
}
