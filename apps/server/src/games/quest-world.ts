import { defineGame, type PlayerId, type GameContext } from '@sinki/platform-core';

export interface ShopItem {
  id: string;
  name: string;
  category: 'weapon' | 'gear' | 'hat' | 'tool';
  cost: number;
  currency: 'coins' | 'gems';
  icon: string;
  description: string;
  effect?: {
    speedBoost?: number;
    jumpBoost?: number;
    staffType?: string;
    hasMagnet?: boolean;
    visual?: string;
  };
}

export const ITEMS_CATALOG: Record<string, ShopItem> = {
  plasma_staff: {
    id: 'plasma_staff',
    name: 'Arcane Plasma Staff',
    category: 'weapon',
    cost: 50,
    currency: 'coins',
    icon: '⚡',
    description: 'Fires rapid twin hyper-plasma energy darts with violet burst trails!',
    effect: { staffType: 'plasma_staff' },
  },
  mystic_longbow: {
    id: 'mystic_longbow',
    name: 'Elven Mystic Longbow',
    category: 'weapon',
    cost: 65,
    currency: 'coins',
    icon: '🏹',
    description: 'High-velocity precision glowing arrows with trailing feather luminescence.',
    effect: { staffType: 'mystic_longbow' },
  },
  void_orb: {
    id: 'void_orb',
    name: 'Eldritch Void Wand',
    category: 'weapon',
    cost: 75,
    currency: 'coins',
    icon: '🔮',
    description: 'Launches a heavy explosive void orb that detonates into shockwave embers!',
    effect: { staffType: 'void_orb' },
  },
  techno_blade: {
    id: 'techno_blade',
    name: 'Cyber Energy Blade',
    category: 'weapon',
    cost: 80,
    currency: 'coins',
    icon: '🗡️',
    description: 'A radiant photon blade that slices through targets with crescent energy waves.',
    effect: { staffType: 'techno_blade' },
  },
  void_magnet: {
    id: 'void_magnet',
    name: 'Auto-Collector Void Core',
    category: 'tool',
    cost: 40,
    currency: 'coins',
    icon: '🧲',
    description: 'Magnetically pulls nearby floating coins and crystal shards directly to you!',
    effect: { hasMagnet: true },
  },
  repulsor_boots: {
    id: 'repulsor_boots',
    name: 'Grav-Repulsor Boots',
    category: 'gear',
    cost: 45,
    currency: 'coins',
    icon: '🦘',
    description: 'Anti-gravity thrusters allow high vertical leaping onto cavern cliffs!',
    effect: { jumpBoost: 1.8 },
  },
  speed_thrusters: {
    id: 'speed_thrusters',
    name: 'Overdrive Dash Thrusters',
    category: 'gear',
    cost: 35,
    currency: 'coins',
    icon: '👟',
    description: 'Sprint 45% faster across the cavern tunnels!',
    effect: { speedBoost: 1.45 },
  },
  cyber_hood: {
    id: 'cyber_hood',
    name: 'Technomancer Cyber Hood',
    category: 'hat',
    cost: 60,
    currency: 'coins',
    icon: '🥷',
    description: 'A shadowy cowl with a piercing horizontal cyan neon visor.',
    effect: { visual: 'cyber_hood' },
  },
  abyssal_crown: {
    id: 'abyssal_crown',
    name: 'Crown of the Crystal Deep',
    category: 'hat',
    cost: 110,
    currency: 'coins',
    icon: '👑',
    description: 'A crystalline coronet infused with concentrated void energy.',
    effect: { visual: 'abyssal_crown' },
  },
  drone_visor: {
    id: 'drone_visor',
    name: 'Holo-Targeting Visor',
    category: 'hat',
    cost: 75,
    currency: 'coins',
    icon: '🥽',
    description: 'High-tech optical HUD that highlights targets and secret doors in bright amber.',
    effect: { visual: 'drone_visor' },
  },
};

export interface NPCDef {
  id: string;
  name: string;
  title: string;
  emoji: string;
  x: number;
  y: number;
  z: number;
  color: number;
  dialogue: string[];
  shopItems?: string[];
  quest?: {
    id: string;
    title: string;
    description: string;
    targetType: 'mine_crystal' | 'shoot_targets' | 'secret_wall';
    targetCount: number;
    rewardCoins: number;
    rewardGems: number;
  };
}

export const INITIAL_NPCS: NPCDef[] = [
  {
    id: 'bolt_mechanic',
    name: 'Bolt',
    title: 'Clockwork Steam Automaton',
    emoji: '🤖',
    x: -8,
    y: 0,
    z: 5,
    color: 0x64748b,
    dialogue: [
      '*CLANK! HISS!* What do you want? Can’t you see this steam boiler is about to pop a gasket?!',
      'The damp chill of these spooky woods is corroding my gear trains! I need high-resonance energy to fuel the core.',
      'Harvest 3 Glowing Power Crystals from around the plaza so I can keep our generator humming!',
    ],
    quest: {
      id: 'repair_generator',
      title: 'Power the Steam Core',
      description: 'Harvest 3 glowing power crystals from the woods floor.',
      targetType: 'mine_crystal',
      targetCount: 3,
      rewardCoins: 60,
      rewardGems: 6,
    },
  },
  {
    id: 'dr_vex',
    name: 'Dr. Vex',
    title: 'Eccentric Nightshade Alchemist',
    emoji: '🧪',
    x: 8,
    y: 0,
    z: 5,
    color: 0xa855f7,
    dialogue: [
      'Aha! A fellow initiate of the moonlit arcane arts! Smell the bubbling nightshade and ionized ozone?!',
      'I have suspended practice target wards throughout the trees to gather spectral impact metrics!',
      'Take aim and left-click your staff to shatter 4 target boards for my alchemical calculations!',
    ],
    quest: {
      id: 'target_practice',
      title: 'Practice Target Resonance',
      description: 'Shatter 4 target boards floating in the woods.',
      targetType: 'shoot_targets',
      targetCount: 4,
      rewardCoins: 75,
      rewardGems: 8,
    },
  },
  {
    id: 'commander_vance',
    name: 'Commander Vance',
    title: 'Tower Vanguard Knight',
    emoji: '🛡️',
    x: 0,
    y: 0,
    z: -8,
    color: 0x0ea5e9,
    dialogue: [
      'Halt and be recognized, spellblade! You stand before the northern Stone Watchtower.',
      'A cracked runic barrier seals the tower doorway ahead. Blast it open with your spells to breach the vault!',
      'Inspect my Reliquary for enchanted blades and repulsor boots, and watch your flank if you become the Bounty!',
    ],
    shopItems: [
      'plasma_staff',
      'techno_blade',
      'void_magnet',
      'repulsor_boots',
      'speed_thrusters',
      'cyber_hood',
      'abyssal_crown',
      'drone_visor',
    ],
    quest: {
      id: 'crack_secret_wall',
      title: 'Breach the Tower Vault',
      description: 'Find and blast open the cracked rune barrier at the base of the Stone Tower!',
      targetType: 'secret_wall',
      targetCount: 1,
      rewardCoins: 100,
      rewardGems: 10,
    },
  },
];

export interface HarvestableNode {
  id: string;
  type: 'crystal' | 'gold_coin' | 'target_drone' | 'secret_wall' | 'steam_vent';
  x: number;
  y: number;
  z: number;
  color: number;
  active: boolean;
  respawnTimeRemaining: number;
  respawnDurationSec: number;
  coinsReward: number;
  gemsReward?: number;
  health?: number;
}

export interface PlayerWorldState {
  playerId: PlayerId;
  nickname: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isMoving: boolean;
  color: string;
  coins: number;
  gems: number;
  inventory: string[];
  equippedStaff: string;
  equippedHat: string | null;
  speedMultiplier: number;
  jumpMultiplier: number;
  hasMagnet: boolean;
  isBounty: boolean;
  bountyScore: number;
  activeQuest: {
    id: string;
    progress: number;
    target: number;
    completed: boolean;
  } | null;
}

export interface WorldEvent {
  id: string;
  text: string;
  timestamp: number;
}

export interface QuestWorldState {
  players: Record<PlayerId, PlayerWorldState>;
  harvestables: HarvestableNode[];
  recentEvents: WorldEvent[];
  currentBountyPlayerId: string | null;
  bountySurvivalTick: number;
}

const PLAYER_COLORS = [
  '#06b6d4', '#a855f7', '#ec4899', '#3b82f6',
  '#10b981', '#f59e0b', '#8b5cf6', '#ef4444',
];

function generateCavernNodes(): HarvestableNode[] {
  return [
    // Glowing Abyssal Crystals
    { id: 'c1', type: 'crystal', x: -15, y: 0.6, z: 12, color: 0x06b6d4, active: true, respawnTimeRemaining: 0, respawnDurationSec: 10, coinsReward: 20, gemsReward: 2 },
    { id: 'c2', type: 'crystal', x: 15, y: 0.6, z: 12, color: 0xa855f7, active: true, respawnTimeRemaining: 0, respawnDurationSec: 10, coinsReward: 20, gemsReward: 2 },
    { id: 'c3', type: 'crystal', x: -32, y: 0.6, z: -18, color: 0xec4899, active: true, respawnTimeRemaining: 0, respawnDurationSec: 12, coinsReward: 25, gemsReward: 3 },
    { id: 'c4', type: 'crystal', x: 38, y: 0.6, z: -25, color: 0x10b981, active: true, respawnTimeRemaining: 0, respawnDurationSec: 12, coinsReward: 20, gemsReward: 2 },
    { id: 'c5', type: 'crystal', x: -5, y: 0.6, z: 32, color: 0xf59e0b, active: true, respawnTimeRemaining: 0, respawnDurationSec: 14, coinsReward: 30, gemsReward: 4 },
    { id: 'c6', type: 'crystal', x: 45, y: 0.6, z: 35, color: 0x38bdf8, active: true, respawnTimeRemaining: 0, respawnDurationSec: 15, coinsReward: 35, gemsReward: 5 },
    { id: 'c7', type: 'crystal', x: -45, y: 0.6, z: 30, color: 0xa855f7, active: true, respawnTimeRemaining: 0, respawnDurationSec: 15, coinsReward: 35, gemsReward: 5 },
    { id: 'c8', type: 'crystal', x: 25, y: 0.6, z: -55, color: 0xf43f5e, active: true, respawnTimeRemaining: 0, respawnDurationSec: 18, coinsReward: 40, gemsReward: 6 },

    // Scattered Energy Cores / Gold Coins
    { id: 'coin1', type: 'gold_coin', x: -4, y: 0.4, z: 2, color: 0xffd700, active: true, respawnTimeRemaining: 0, respawnDurationSec: 6, coinsReward: 6 },
    { id: 'coin2', type: 'gold_coin', x: 4, y: 0.4, z: 2, color: 0xffd700, active: true, respawnTimeRemaining: 0, respawnDurationSec: 6, coinsReward: 6 },
    { id: 'coin3', type: 'gold_coin', x: -14, y: 0.4, z: -10, color: 0xffd700, active: true, respawnTimeRemaining: 0, respawnDurationSec: 6, coinsReward: 6 },
    { id: 'coin4', type: 'gold_coin', x: 14, y: 0.4, z: -10, color: 0xffd700, active: true, respawnTimeRemaining: 0, respawnDurationSec: 6, coinsReward: 6 },
    { id: 'coin5', type: 'gold_coin', x: 0, y: 0.4, z: 16, color: 0xffd700, active: true, respawnTimeRemaining: 0, respawnDurationSec: 6, coinsReward: 8 },
    { id: 'coin6', type: 'gold_coin', x: -28, y: 0.4, z: -25, color: 0xffd700, active: true, respawnTimeRemaining: 0, respawnDurationSec: 8, coinsReward: 10 },
    { id: 'coin7', type: 'gold_coin', x: 30, y: 0.4, z: -40, color: 0xffd700, active: true, respawnTimeRemaining: 0, respawnDurationSec: 8, coinsReward: 10 },
    { id: 'coin8', type: 'gold_coin', x: 20, y: 0.4, z: 45, color: 0xffd700, active: true, respawnTimeRemaining: 0, respawnDurationSec: 8, coinsReward: 10 },

    // Floating Target Drones
    { id: 'target1', type: 'target_drone', x: -15, y: 3.5, z: -22, color: 0xff0055, active: true, respawnTimeRemaining: 0, respawnDurationSec: 8, coinsReward: 18, gemsReward: 1 },
    { id: 'target2', type: 'target_drone', x: 0, y: 4.8, z: -18, color: 0x00f0ff, active: true, respawnTimeRemaining: 0, respawnDurationSec: 8, coinsReward: 22, gemsReward: 2 },
    { id: 'target3', type: 'target_drone', x: 18, y: 3.8, z: -24, color: 0xffb703, active: true, respawnTimeRemaining: 0, respawnDurationSec: 8, coinsReward: 18, gemsReward: 1 },
    { id: 'target4', type: 'target_drone', x: -35, y: 4.5, z: 10, color: 0x7209b7, active: true, respawnTimeRemaining: 0, respawnDurationSec: 8, coinsReward: 20, gemsReward: 1 },
    { id: 'target5', type: 'target_drone', x: 38, y: 4.5, z: 12, color: 0x06d6a0, active: true, respawnTimeRemaining: 0, respawnDurationSec: 8, coinsReward: 20, gemsReward: 1 },
    { id: 'target6', type: 'target_drone', x: 42, y: 5.0, z: -48, color: 0xf43f5e, active: true, respawnTimeRemaining: 0, respawnDurationSec: 10, coinsReward: 25, gemsReward: 2 },

    // Secret Wall (Inside North Watchtower Alcove)
    { id: 'secret_wall', type: 'secret_wall', x: 0, y: 2.0, z: -29.6, color: 0x7c3aed, active: true, respawnTimeRemaining: 0, respawnDurationSec: 30, coinsReward: 50, gemsReward: 5, health: 3 },

    // Steam Vent / Repulsor Geysers
    { id: 'vent1', type: 'steam_vent', x: 18, y: 0.2, z: 18, color: 0x06b6d4, active: true, respawnTimeRemaining: 0, respawnDurationSec: 0, coinsReward: 0 },
    { id: 'vent2', type: 'steam_vent', x: -35, y: 0.2, z: -35, color: 0x06b6d4, active: true, respawnTimeRemaining: 0, respawnDurationSec: 0, coinsReward: 0 },
  ];
}

export const questWorldGame = defineGame<QuestWorldState, any, any>({
  id: 'quest-world',
  name: 'The Deep Crystal Dungeon (Lead Designer Edition)',
  description: 'Descend into the bioluminescent Crystal Cavern! Wield your Technomancer staff, command your companion drone, blast targets, discover secret vaults, and play Bounty Hunter tag!',
  players: {
    min: 1,
    max: 10,
  },

  setup(ctx: GameContext): QuestWorldState {
    const players: Record<PlayerId, PlayerWorldState> = {};
    let firstPlayerId: string | null = null;

    ctx.seats.forEach((seat, idx) => {
      if (seat.playerId) {
        if (!firstPlayerId) firstPlayerId = seat.playerId;
        players[seat.playerId] = {
          playerId: seat.playerId,
          nickname: seat.nickname || `Technomancer_${idx + 1}`,
          x: (idx - 1) * 3,
          y: 0,
          z: 0 + (idx % 2) * 2,
          yaw: 0,
          isMoving: false,
          color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
          coins: 25,
          gems: 3,
          inventory: ['plasma_staff', 'mystic_longbow', 'void_orb'],
          equippedStaff: 'plasma_staff',
          equippedHat: 'cyber_hood',
          speedMultiplier: 1.0,
          jumpMultiplier: 1.0,
          hasMagnet: false,
          isBounty: idx === 0, // First player starts as Bounty!
          bountyScore: 0,
          activeQuest: null,
        };
      }
    });

    return {
      players,
      harvestables: generateCavernNodes(),
      recentEvents: [
        { id: 'welcome', text: '🔮 Welcome to the Spooky Woods & Citadel! Press [1], [2], [3] to swap ranged weapons and [V] to toggle camera view!', timestamp: Date.now() },
      ],
      currentBountyPlayerId: firstPlayerId,
      bountySurvivalTick: 0,
    };
  },

  processAction(state: QuestWorldState, action: any, playerId: PlayerId, ctx: GameContext) {
    if (!state.players[playerId]) {
      const idx = Object.keys(state.players).length;
      const seat = ctx.seats.find((s) => s.playerId === playerId);
      const isFirst = idx === 0;
      state.players[playerId] = {
        playerId,
        nickname: seat?.nickname || `Technomancer_${idx + 1}`,
        x: (Math.random() - 0.5) * 6,
        y: 0,
        z: (Math.random() - 0.5) * 4,
        yaw: 0,
        isMoving: false,
        color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
        coins: 25,
        gems: 3,
        inventory: ['plasma_staff', 'mystic_longbow', 'void_orb'],
        equippedStaff: 'plasma_staff',
        equippedHat: 'cyber_hood',
        speedMultiplier: 1.0,
        jumpMultiplier: 1.0,
        hasMagnet: false,
        isBounty: isFirst,
        bountyScore: 0,
        activeQuest: null,
      };
      if (isFirst) {
        state.currentBountyPlayerId = playerId;
      }
    }

    const player = state.players[playerId];

    switch (action.type) {
      case 'move': {
        if (typeof action.x === 'number' && typeof action.z === 'number') {
          player.x = action.x;
          player.y = action.y ?? player.y;
          player.z = action.z;
          player.yaw = action.yaw ?? player.yaw;
          player.isMoving = !!action.isMoving;
        }
        return { valid: true, nextState: state };
      }

      case 'accept_quest': {
        const npc = INITIAL_NPCS.find((n) => n.id === action.npcId);
        if (!npc || !npc.quest) {
          return { valid: false, error: 'NPC has no quest' };
        }
        player.activeQuest = {
          id: npc.quest.id,
          progress: 0,
          target: npc.quest.targetCount,
          completed: false,
        };
        state.recentEvents.unshift({
          id: `${Date.now()}`,
          text: `📜 ${player.nickname} accepted "${npc.quest.title}" from ${npc.name}!`,
          timestamp: Date.now(),
        });
        if (state.recentEvents.length > 20) state.recentEvents.pop();
        return { valid: true, nextState: state };
      }

      case 'claim_quest': {
        const npc = INITIAL_NPCS.find((n) => n.id === action.npcId);
        if (!npc || !npc.quest || !player.activeQuest || player.activeQuest.id !== npc.quest.id) {
          return { valid: false, error: 'No matching active quest' };
        }
        if (!player.activeQuest.completed) {
          return { valid: false, error: 'Quest requirements not yet met!' };
        }

        player.coins += npc.quest.rewardCoins;
        player.gems += npc.quest.rewardGems;
        player.activeQuest = null;

        state.recentEvents.unshift({
          id: `${Date.now()}`,
          text: `🎉 ${player.nickname} completed "${npc.quest.title}" (+${npc.quest.rewardCoins} Coins & +${npc.quest.rewardGems} Gems)!`,
          timestamp: Date.now(),
        });
        if (state.recentEvents.length > 20) state.recentEvents.pop();
        return { valid: true, nextState: state };
      }

      case 'shoot_target': {
        const targetNode = state.harvestables.find((h) => h.id === action.targetId);
        if (!targetNode || !targetNode.active) {
          return { valid: false, error: 'Target not available' };
        }

        if (targetNode.type === 'target_drone') {
          targetNode.active = false;
          targetNode.respawnTimeRemaining = targetNode.respawnDurationSec;

          player.coins += targetNode.coinsReward;
          if (targetNode.gemsReward) player.gems += targetNode.gemsReward;

          // Check quest progress for Dr. Vex
          if (player.activeQuest && !player.activeQuest.completed && player.activeQuest.id === 'target_practice') {
            player.activeQuest.progress += 1;
            if (player.activeQuest.progress >= player.activeQuest.target) {
              player.activeQuest.completed = true;
            }
          }

          state.recentEvents.unshift({
            id: `${Date.now()}`,
            text: `🎯 ${player.nickname} blasted a Target Drone (+${targetNode.coinsReward} Coins)!`,
            timestamp: Date.now(),
          });
          if (state.recentEvents.length > 20) state.recentEvents.pop();
        } else if (targetNode.type === 'secret_wall') {
          targetNode.health = (targetNode.health ?? 3) - 1;
          if (targetNode.health <= 0) {
            targetNode.active = false;
            targetNode.respawnTimeRemaining = targetNode.respawnDurationSec;
            targetNode.health = 3;

            player.coins += targetNode.coinsReward;
            if (targetNode.gemsReward) player.gems += targetNode.gemsReward;

            // Check quest progress for Commander Vance
            if (player.activeQuest && !player.activeQuest.completed && player.activeQuest.id === 'crack_secret_wall') {
              player.activeQuest.progress += 1;
              player.activeQuest.completed = true;
            }

            state.recentEvents.unshift({
              id: `${Date.now()}`,
              text: `💥 ${player.nickname} BREACHED THE SECRET VAULT WALL (+${targetNode.coinsReward} Coins, +${targetNode.gemsReward} Gems)!`,
              timestamp: Date.now(),
            });
            if (state.recentEvents.length > 20) state.recentEvents.pop();
          } else {
            state.recentEvents.unshift({
              id: `${Date.now()}`,
              text: `🧱 Secret Wall cracked! (${targetNode.health} hits remaining)`,
              timestamp: Date.now(),
            });
            if (state.recentEvents.length > 20) state.recentEvents.pop();
          }
        }

        return { valid: true, nextState: state };
      }

      case 'harvest_resource': {
        const node = state.harvestables.find((h) => h.id === action.resourceId);
        if (!node || !node.active) {
          return { valid: false, error: 'Resource unavailable' };
        }

        const dx = player.x - node.x;
        const dz = player.z - node.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        // Allow longer distance if player has void magnet
        const maxDist = player.hasMagnet ? 9.0 : 6.0;
        if (dist > maxDist) {
          return { valid: false, error: 'Too far away' };
        }

        player.coins += node.coinsReward;
        if (node.gemsReward) player.gems += node.gemsReward;

        if (node.respawnDurationSec > 0) {
          node.active = false;
          node.respawnTimeRemaining = node.respawnDurationSec;
        }

        // Check quest progress for Bolt
        if (player.activeQuest && !player.activeQuest.completed) {
          if (node.type === 'crystal' && player.activeQuest.id === 'repair_generator') {
            player.activeQuest.progress += 1;
            if (player.activeQuest.progress >= player.activeQuest.target) {
              player.activeQuest.completed = true;
            }
          }
        }

        state.recentEvents.unshift({
          id: `${Date.now()}`,
          text: `✨ ${player.nickname} harvested a ${node.type.replace('_', ' ')} (+${node.coinsReward} Coins)!`,
          timestamp: Date.now(),
        });
        if (state.recentEvents.length > 20) state.recentEvents.pop();
        return { valid: true, nextState: state };
      }

      case 'tag_bounty': {
        const targetPlayerId = action.targetPlayerId as PlayerId;
        const targetPlayer = state.players[targetPlayerId];
        if (!targetPlayer) {
          return { valid: false, error: 'Target player not found' };
        }

        if (targetPlayer.isBounty && targetPlayer.playerId !== player.playerId) {
          // Transfer bounty to hunter!
          targetPlayer.isBounty = false;
          player.isBounty = true;
          state.currentBountyPlayerId = player.playerId;

          const bountyJackpot = 50;
          player.coins += bountyJackpot;
          player.bountyScore += 1;

          state.recentEvents.unshift({
            id: `${Date.now()}`,
            text: `👑 BOUNTY TAGGED! ${player.nickname} tagged ${targetPlayer.nickname} and claimed the +${bountyJackpot} Coin Jackpot!`,
            timestamp: Date.now(),
          });
          if (state.recentEvents.length > 20) state.recentEvents.pop();
        }
        return { valid: true, nextState: state };
      }

      case 'buy_item': {
        const item = ITEMS_CATALOG[action.itemId];
        if (!item) {
          return { valid: false, error: 'Item not found in catalog' };
        }
        if (player.inventory.includes(item.id)) {
          return { valid: false, error: 'You already own this item!' };
        }

        if (item.currency === 'coins') {
          if (player.coins < item.cost) {
            return { valid: false, error: `Need ${item.cost} coins (you have ${player.coins})` };
          }
          player.coins -= item.cost;
        } else {
          if (player.gems < item.cost) {
            return { valid: false, error: `Need ${item.cost} gems (you have ${player.gems})` };
          }
          player.gems -= item.cost;
        }

        player.inventory.push(item.id);

        // Apply item effect immediately
        if (item.category === 'weapon') {
          player.equippedStaff = item.id;
        } else if (item.category === 'hat') {
          player.equippedHat = item.id;
        }

        if (item.effect?.speedBoost) {
          player.speedMultiplier = Math.max(player.speedMultiplier, item.effect.speedBoost);
        }
        if (item.effect?.jumpBoost) {
          player.jumpMultiplier = Math.max(player.jumpMultiplier, item.effect.jumpBoost);
        }
        if (item.effect?.hasMagnet) {
          player.hasMagnet = true;
        }

        state.recentEvents.unshift({
          id: `${Date.now()}`,
          text: `🛍️ ${player.nickname} equipped ${item.icon} ${item.name}!`,
          timestamp: Date.now(),
        });
        if (state.recentEvents.length > 20) state.recentEvents.pop();
        return { valid: true, nextState: state };
      }

      case 'equip_item': {
        if (!action.itemId) return { valid: false };
        const item = ITEMS_CATALOG[action.itemId];
        if (!item || !player.inventory.includes(item.id)) return { valid: false };

        if (item.category === 'weapon') {
          player.equippedStaff = item.id;
        } else if (item.category === 'hat') {
          player.equippedHat = player.equippedHat === item.id ? null : item.id;
        }
        return { valid: true, nextState: state };
      }

      default:
        return { valid: true, nextState: state };
    }
  },

  tick(state: QuestWorldState, dtMs: number, _ctx: GameContext): QuestWorldState {
    const dtSec = dtMs / 1000;

    // Advance harvestable respawn timers
    for (const node of state.harvestables) {
      if (!node.active && node.respawnDurationSec > 0) {
        node.respawnTimeRemaining -= dtSec;
        if (node.respawnTimeRemaining <= 0) {
          node.active = true;
          node.respawnTimeRemaining = 0;
          if (node.type === 'secret_wall') node.health = 3;
        }
      }
    }

    // Bounty survival timer (award survival coins every 3 seconds to current bounty)
    state.bountySurvivalTick += dtSec;
    if (state.bountySurvivalTick >= 3.0) {
      state.bountySurvivalTick = 0;
      if (state.currentBountyPlayerId && state.players[state.currentBountyPlayerId]) {
        state.players[state.currentBountyPlayerId].coins += 2;
      }
    }

    return state;
  },

  filterPlayerView(state: QuestWorldState, viewerPlayerId: PlayerId | null) {
    const myPlayer = viewerPlayerId ? state.players[viewerPlayerId] : null;

    return {
      npcs: INITIAL_NPCS,
      catalog: ITEMS_CATALOG,
      harvestables: state.harvestables.map((h) => ({
        id: h.id,
        type: h.type,
        x: h.x,
        y: h.y,
        z: h.z,
        color: h.color,
        active: h.active,
        coinsReward: h.coinsReward,
        gemsReward: h.gemsReward,
        health: h.health,
      })),
      players: Object.values(state.players).map((p) => ({
        playerId: p.playerId,
        nickname: p.nickname,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        isMoving: p.isMoving,
        color: p.color,
        equippedStaff: p.equippedStaff,
        equippedHat: p.equippedHat,
        isBounty: p.isBounty,
        bountyScore: p.bountyScore,
        isMe: p.playerId === viewerPlayerId,
      })),
      currentBountyPlayerId: state.currentBountyPlayerId,
      me: myPlayer
        ? {
            playerId: myPlayer.playerId,
            nickname: myPlayer.nickname,
            coins: myPlayer.coins,
            gems: myPlayer.gems,
            inventory: myPlayer.inventory,
            equippedStaff: myPlayer.equippedStaff,
            equippedHat: myPlayer.equippedHat,
            speedMultiplier: myPlayer.speedMultiplier,
            jumpMultiplier: myPlayer.jumpMultiplier,
            hasMagnet: myPlayer.hasMagnet,
            isBounty: myPlayer.isBounty,
            bountyScore: myPlayer.bountyScore,
            activeQuest: myPlayer.activeQuest,
          }
        : null,
      events: state.recentEvents.slice(0, 10),
    };
  },
});
