# How game opponents decide

In ten of the [simulations](games-guide.md) you play against the computer. This page explains how those opponents choose, for teachers who want to discuss it and for people who write games.

## In short

Each opponent has a name, a short background and three settings. A small program in your browser turns those settings and the last few rounds into a move. No AI service is called, and nothing you do is sent anywhere.

| Setting | What it does |
|---|---|
| Cooperation | How ready the opponent is to act for the group |
| Risk | How far it will move from the safe choice |
| Memory | How much the earlier rounds change the next move |

There is some chance in each move, so the same opponent does not play every game alike.

## The characters

| Game | Opponents behave like |
|---|---|
| Public Good Game | Someone who gives if others give, a free-rider, a matcher and someone who always gives |
| Prisoner's Dilemma | Tit for tat, a grudge-holder, one who repeats what worked, and one who is hard to predict |
| Commons Crisis | A saver, a heavy user, a rule-maker and one who follows the average |

The characters are made up. Their jobs and home towns are colour, and no conclusion should be drawn from them about real people.

## In teaching

Ask players to describe an opponent's rule after five rounds, then to test it. Tell them the settings afterwards.

## For contributors

| File | Holds |
|---|---|
| `data/game-agents.json` | The opponents for each game |
| `js/game-agents.js` | The program that chooses a move |

```html
<script src="/js/game-agents.js"></script>
<script>
  var agents = new IMGameAgents('public-good-game');
  agents.getAllDecisions({
    round: 3, totalRounds: 10, history: history,
    availableActions: ['contribute'],
    context: { max_contribution: 100 }
  }).then(function (moves) { /* one move for each opponent */ });
</script>
```

To add an opponent, add an entry under its game in the JSON file with a new `id`, a name, a role and the three settings. Play ten rounds against it before you publish. Avoid backgrounds that repeat a stereotype about a community.
