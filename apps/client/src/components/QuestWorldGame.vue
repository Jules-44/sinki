<template>
  <div class="quest-world-container">
    <!-- Three.js Canvas Viewport -->
    <div
      ref="canvasContainer"
      class="viewport-canvas"
      @pointerdown="handleCanvasPointerDown"
    ></div>

    <!-- Top Status Bar -->
    <header class="hud-top">
      <div class="hud-left">
        <!-- Coins and Gems Wallet -->
        <div class="wallet-badge glass-panel">
          <div class="wallet-stat coins-stat">
            <span class="wallet-icon">🪙</span>
            <span class="wallet-val">{{ myCoins }}</span>
            <transition name="pop">
              <span v-if="coinDelta !== null" class="delta-badge pos">+{{ coinDelta }}</span>
            </transition>
          </div>
          <div class="wallet-divider"></div>
          <div class="wallet-stat gems-stat">
            <span class="wallet-icon">💎</span>
            <span class="wallet-val">{{ myGems }}</span>
            <transition name="pop">
              <span v-if="gemDelta !== null" class="delta-badge gem-pos">+{{ gemDelta }}</span>
            </transition>
          </div>
        </div>

        <!-- Active Quest Widget -->
        <div v-if="activeQuest" class="quest-tracker glass-panel">
          <div class="quest-header">
            <span class="quest-icon">📜</span>
            <span class="quest-title">{{ activeQuestDef?.title || 'Active Quest' }}</span>
          </div>
          <div class="quest-progress-bar">
            <div
              class="quest-progress-fill"
              :style="{ width: `${Math.min(100, (activeQuest.progress / activeQuest.target) * 100)}%` }"
            ></div>
          </div>
          <div class="quest-status-text">
            <span>{{ activeQuest.progress }} / {{ activeQuest.target }}</span>
            <span v-if="activeQuest.completed" class="quest-ready-badge">Ready to Claim!</span>
          </div>
        </div>
      </div>

      <!-- Center: Bounty Tag Status & Forest Location -->
      <div class="hud-center">
        <!-- Bounty Hunter Mode Banner -->
        <div :class="['bounty-banner', 'glass-panel', { 'is-me-bounty': isMeBounty }]">
          <span class="bounty-crown">👑</span>
          <div class="bounty-info">
            <div v-if="isMeBounty" class="bounty-status-active">
              YOU ARE THE WOODS BOUNTY! SURVIVE (+2🪙 / 3s)
            </div>
            <div v-else-if="currentBountyNickname" class="bounty-status-hunt">
              HUNT THE BOUNTY: <strong>{{ currentBountyNickname }}</strong> (+50🪙 Jackpot!)
            </div>
            <div v-else class="bounty-status-ready">
              BOUNTY DRILL ACTIVE • STRIKE TO CLAIM!
            </div>
          </div>
        </div>

        <!-- Room & Staff Pill -->
        <div class="room-pill glass-panel">
          <span class="room-dot pulse"></span>
          <span class="room-title">SPOOKY WOODS & TOWER</span>
          <span class="room-sep">|</span>
          <span class="staff-badge">🔮 {{ currentStaffName }}</span>
          <span class="room-sep">|</span>
          <span class="online-count">{{ otherPlayers.length + 1 }} Adventurers Online</span>
        </div>
      </div>

      <!-- Top Right: Action Buttons -->
      <div class="hud-right">
        <button class="hud-btn glass-panel" @click="toggleCameraMode" title="Toggle View Mode: Far / Close / 1st-Person (Press [V])">
          <span class="hud-btn-icon">👁️</span>
          <span class="hud-btn-label">{{ cameraModeLabel }} [V]</span>
        </button>
        <button
          class="hud-btn glass-panel"
          :class="{ 'btn-active-glow': invertMouseY }"
          @click="toggleInvertY"
          title="Toggle Invert Vertical Look / Touchpad (Press [Y])"
        >
          <span class="hud-btn-icon">↕️</span>
          <span class="hud-btn-label">Invert Y: {{ invertMouseY ? 'ON' : 'OFF' }} [Y]</span>
        </button>
        <button class="hud-btn glass-panel" @click="triggerStaffBlast" title="Fire Equipped Weapon (Left Click or [F])">
          <span class="hud-btn-icon">⚡</span>
          <span class="hud-btn-label">Attack [Click]</span>
        </button>
        <button class="hud-btn glass-panel" @click="toggleShop" title="Open Armory (Press [B])">
          <span class="hud-btn-icon">🏛️</span>
          <span class="hud-btn-label">Reliquary [B]</span>
        </button>
        <button class="hud-btn glass-panel" @click="showHelp = !showHelp" title="Controls Help">
          <span class="hud-btn-icon">📖</span>
          <span class="hud-btn-label">Guide</span>
        </button>
      </div>
    </header>

    <!-- Crosshair Target Center Indicator -->
    <div class="aim-crosshair">
      <div class="crosshair-rune"></div>
    </div>

    <!-- Click to Aim / Lock Pointer Banner -->
    <transition name="fade">
      <div
        v-if="!isPointerLocked && !showHelp && !isShopOpen && !activeDialogueNpc"
        class="pointer-lock-prompt glass-panel"
        @click="requestPointerLock"
      >
        <span class="lock-icon">🎯</span>
        <span class="lock-text">Click Screen to Lock Mouse & Aim (Press [Y] to Invert Y)</span>
      </div>
    </transition>

    <!-- 3 Switchable Ranged Weapons Quickbar -->
    <div class="weapons-quickbar glass-panel">
      <button
        v-for="w in availableRangedWeapons"
        :key="w.id"
        :class="['weapon-slot', { active: myEquippedStaff === w.id }]"
        @click="switchWeapon(w.id)"
        :title="`${w.name} (Press [${w.slot}])`"
      >
        <span class="weapon-slot-key">{{ w.slot }}</span>
        <span class="weapon-slot-icon">{{ w.icon }}</span>
        <div class="weapon-slot-meta">
          <span class="weapon-slot-name">{{ w.shortName }}</span>
          <span class="weapon-slot-type">{{ w.typeDesc }}</span>
        </div>
      </button>
    </div>

    <!-- Floating Combo / Score Banner -->
    <transition name="combo-pop">
      <div v-if="floatingBannerText" class="floating-banner glass-panel">
        {{ floatingBannerText }}
      </div>
    </transition>

    <!-- Context Interaction Prompt (e.g. "[E] Speak with Bolt") -->
    <transition name="bounce-prompt">
      <div v-if="nearbyTarget" class="interaction-prompt glass-panel" @click="triggerInteraction">
        <span class="key-pill">E</span>
        <span class="prompt-msg">{{ nearbyTarget.prompt }}</span>
      </div>
    </transition>

    <!-- Recent World Event Ticker -->
    <div class="event-ticker">
      <transition-group name="ticker-item">
        <div v-for="evt in latestEvents" :key="evt.id" class="event-pill glass-panel">
          {{ evt.text }}
        </div>
      </transition-group>
    </div>

    <!-- On-Screen Controls for Touch / Action Bar -->
    <div class="touch-controls-bar">
      <button class="touch-action-btn shoot-btn" @touchstart.prevent="triggerStaffBlast" @click="triggerStaffBlast">
        <span>⚡ ATTACK [Click]</span>
      </button>
      <button class="touch-action-btn cam-btn" @touchstart.prevent="toggleCameraMode" @click="toggleCameraMode">
        <span>👁️ {{ cameraModeLabel }}</span>
      </button>
      <button class="touch-action-btn jump-btn" @touchstart.prevent="triggerJump" @click="triggerJump">
        <span>🦘 LEAP [Space]</span>
      </button>
      <button
        v-if="nearbyTarget"
        class="touch-action-btn interact-btn"
        @touchstart.prevent="triggerInteraction"
        @click="triggerInteraction"
      >
        <span>💬 INTERACT [E]</span>
      </button>
    </div>

    <!-- NPC Dialogue Modal -->
    <div v-if="activeDialogueNpc" class="modal-backdrop" @click.self="closeDialogue">
      <div class="dialogue-card glass-panel">
        <div class="dialogue-header">
          <div class="npc-avatar">{{ activeDialogueNpc.emoji }}</div>
          <div class="npc-info">
            <h3 class="npc-name">{{ activeDialogueNpc.name }}</h3>
            <span class="npc-title">{{ activeDialogueNpc.title }}</span>
          </div>
          <button class="close-btn" @click="closeDialogue">✕</button>
        </div>

        <div class="dialogue-body">
          <p class="dialogue-text">
            {{ activeDialogueNpc.dialogue[dialoguePage] || activeDialogueNpc.dialogue[0] }}
          </p>

          <!-- Quest Offering Info if available -->
          <div v-if="activeDialogueNpc.quest" class="quest-offer-box">
            <div class="offer-header">
              <span class="offer-badge">WOODS CONTRACT</span>
              <span class="offer-title">{{ activeDialogueNpc.quest.title }}</span>
            </div>
            <p class="offer-desc">{{ activeDialogueNpc.quest.description }}</p>
            <div class="offer-rewards">
              <span>Contract Payout:</span>
              <span class="reward-tag">🪙 +{{ activeDialogueNpc.quest.rewardCoins }} Coins</span>
              <span class="reward-tag">💎 +{{ activeDialogueNpc.quest.rewardGems }} Gems</span>
            </div>
          </div>
        </div>

        <div class="dialogue-footer">
          <!-- Next Dialogue Page -->
          <button
            v-if="dialoguePage < activeDialogueNpc.dialogue.length - 1"
            class="dialogue-btn primary"
            @click="dialoguePage++"
          >
            Next ➜
          </button>

          <!-- Quest Action Buttons -->
          <template v-else>
            <button
              v-if="canClaimQuestFromNpc(activeDialogueNpc)"
              class="dialogue-btn success pulse"
              @click="claimQuest(activeDialogueNpc)"
            >
              🎉 Claim Reward!
            </button>
            <button
              v-else-if="canAcceptQuestFromNpc(activeDialogueNpc)"
              class="dialogue-btn primary"
              @click="acceptQuest(activeDialogueNpc)"
            >
              📜 Accept Contract
            </button>
          </template>

          <!-- Open Shop if Merchant / Vance -->
          <button
            v-if="activeDialogueNpc.shopItems && activeDialogueNpc.shopItems.length"
            class="dialogue-btn warning"
            @click="openShopFromNpc"
          >
            🏛️ Inspect Reliquary
          </button>

          <button class="dialogue-btn secondary" @click="closeDialogue">
            Leave
          </button>
        </div>
      </div>
    </div>

    <!-- Shop & Backpack Modal -->
    <div v-if="isShopOpen" class="modal-backdrop" @click.self="isShopOpen = false">
      <div class="shop-card glass-panel">
        <div class="shop-header">
          <div class="shop-tabs">
            <button
              :class="['tab-btn', { active: shopTab === 'shop' }]"
              @click="shopTab = 'shop'"
            >
              ⚡ Tower Reliquary
            </button>
            <button
              :class="['tab-btn', { active: shopTab === 'backpack' }]"
              @click="shopTab = 'backpack'"
            >
              🎒 Adventurer Satchel ({{ myInventory.length }})
            </button>
          </div>
          <div class="shop-wallet">
            <span class="wallet-badge-sm">🪙 {{ myCoins }}</span>
            <span class="wallet-badge-sm">💎 {{ myGems }}</span>
            <button class="close-btn" @click="isShopOpen = false">✕</button>
          </div>
        </div>

        <!-- Shop Items Grid -->
        <div v-if="shopTab === 'shop'" class="items-grid">
          <div
            v-for="item in catalogList"
            :key="item.id"
            :class="['item-card', { owned: myInventory.includes(item.id) }]"
          >
            <div class="item-icon-wrap">
              <span class="item-icon">{{ item.icon }}</span>
              <span v-if="myInventory.includes(item.id)" class="owned-ribbon">BOUND</span>
            </div>
            <div class="item-details">
              <div class="item-title">{{ item.name }}</div>
              <div class="item-desc">{{ item.description }}</div>
              <span class="category-tag-sm">{{ item.category.toUpperCase() }}</span>
            </div>
            <div class="item-action-row">
              <span class="item-cost">
                <span v-if="item.currency === 'coins'">🪙 {{ item.cost }}</span>
                <span v-else>💎 {{ item.cost }}</span>
              </span>
              <button
                v-if="!myInventory.includes(item.id)"
                class="buy-btn"
                :disabled="!canAfford(item)"
                @click="buyItem(item)"
              >
                Acquire
              </button>
              <button
                v-else-if="item.category === 'weapon'"
                class="equip-btn"
                :class="{ equipped: myEquippedStaff === item.id }"
                @click="equipItem(item.id)"
              >
                {{ myEquippedStaff === item.id ? 'Equipped ✓' : 'Attune Weapon' }}
              </button>
              <button
                v-else-if="item.category === 'hat'"
                class="equip-btn"
                :class="{ equipped: myEquippedHat === item.id }"
                @click="equipItem(item.id)"
              >
                {{ myEquippedHat === item.id ? 'Equipped ✓' : 'Wear Helmet' }}
              </button>
              <span v-else class="active-badge">Active Perk ✓</span>
            </div>
          </div>
        </div>

        <!-- Backpack Grid -->
        <div v-else class="items-grid">
          <div v-if="myInventory.length === 0" class="empty-backpack">
            Your satchel is empty! Harvest crystals and shatter arcane wards in the woods to acquire relics!
          </div>
          <div
            v-for="itemId in myInventory"
            :key="itemId"
            class="item-card owned"
          >
            <template v-if="catalog[itemId]">
              <div class="item-icon-wrap">
                <span class="item-icon">{{ catalog[itemId].icon }}</span>
              </div>
              <div class="item-details">
                <div class="item-title">{{ catalog[itemId].name }}</div>
                <div class="item-desc">{{ catalog[itemId].description }}</div>
              </div>
              <div class="item-action-row">
                <span class="category-tag">{{ catalog[itemId].category.toUpperCase() }}</span>
                <button
                  v-if="catalog[itemId].category === 'weapon'"
                  class="equip-btn"
                  :class="{ equipped: myEquippedStaff === itemId }"
                  @click="equipItem(itemId)"
                >
                  {{ myEquippedStaff === itemId ? 'Equipped ✓' : 'Wield' }}
                </button>
                <button
                  v-else-if="catalog[itemId].category === 'hat'"
                  class="equip-btn"
                  :class="{ equipped: myEquippedHat === itemId }"
                  @click="equipItem(itemId)"
                >
                  {{ myEquippedHat === itemId ? 'Equipped ✓' : 'Wear' }}
                </button>
                <span v-else class="active-badge">Active Perk ✓</span>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- Controls Help Overlay Modal -->
    <div v-if="showHelp" class="modal-backdrop" @click.self="showHelp = false">
      <div class="help-card glass-panel">
        <div class="help-header">
          <h3>📖 Spooky Woods & Stone Tower Guide</h3>
          <button class="close-btn" @click="showHelp = false">✕</button>
        </div>
        <div class="help-grid">
          <div class="help-item">
            <span class="help-key">W / S</span>
            <span class="help-desc">Move Forward and Backward</span>
          </div>
          <div class="help-item">
            <span class="help-key">A / D</span>
            <span class="help-desc">Strafe Left and Right</span>
          </div>
          <div class="help-item">
            <span class="help-key">Arrow Keys</span>
            <span class="help-desc">Look around in full 3D (Pitch & Yaw without mouse)</span>
          </div>
          <div class="help-item">
            <span class="help-key">Mouse Look</span>
            <span class="help-desc">Look around in full 3D (Click to Lock / Aim)</span>
          </div>
          <div class="help-item">
            <span class="help-key">Y</span>
            <span class="help-desc">Toggle Invert Y (Invert mouse/touchpad vertical look direction)</span>
          </div>
          <div class="help-item">
            <span class="help-key">Shift</span>
            <span class="help-desc">Hold to Sprint / Run</span>
          </div>
          <div class="help-item">
            <span class="help-key">Left Click or [F]</span>
            <span class="help-desc">Fire equipped weapon at targets, ground, and stone tower vault!</span>
          </div>
          <div class="help-item">
            <span class="help-key">1 / 2 / 3</span>
            <span class="help-desc">Switch Ranged Weapon (Plasma Staff / Mystic Bow / Void Orb)</span>
          </div>
          <div class="help-item">
            <span class="help-key">V</span>
            <span class="help-desc">Cycle Camera View (Far / Close / 1st-Person)</span>
          </div>
          <div class="help-item">
            <span class="help-key">Spacebar</span>
            <span class="help-desc">Leap across stone ledges (boosted by Repulsor Boots)</span>
          </div>
          <div class="help-item">
            <span class="help-key">Escape</span>
            <span class="help-desc">Unlock Mouse / Close Menus</span>
          </div>
          <div class="help-item">
            <span class="help-key">E</span>
            <span class="help-desc">Converse with Bolt, Dr. Vex, and Commander Vance</span>
          </div>
          <div class="help-item">
            <span class="help-key">B</span>
            <span class="help-desc">Open Reliquary to upgrade staves, blades, and gear</span>
          </div>
          <div class="help-item">
            <span class="help-key">👑 Bounty Hunter</span>
            <span class="help-desc">Strike the radiant Bounty player with your spell to seize the 50-Coin Jackpot!</span>
          </div>
          <div class="help-item">
            <span class="help-key">🏰 Stone Tower Vault</span>
            <span class="help-desc">Blast the cracked stone barrier at the base of the Stone Tower to unlock the mystery chest!</span>
          </div>
        </div>
        <button class="dialogue-btn primary full-width" @click="showHelp = false">Enter the Moonlit Woods</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import * as THREE from 'three';
import { platformState, privatePlayerView, sendGameAction } from '../colyseus.js';

// --- Reactive State from Colyseus Sync ---
const view = computed(() => privatePlayerView.value || {});
const myPlayer = computed(() => view.value.me || null);
const otherPlayers = computed(() => (view.value.players || []).filter((p: any) => !p.isMe));
const npcs = computed<any[]>(() => view.value.npcs || []);
const harvestables = computed<any[]>(() => view.value.harvestables || []);
const catalog = computed<Record<string, any>>(() => view.value.catalog || {});
const catalogList = computed(() => Object.values(catalog.value));
const latestEvents = computed<any[]>(() => (view.value.events || []).slice(0, 4));

const currentBountyPlayerId = computed(() => view.value.currentBountyPlayerId || null);
const isMeBounty = computed(() => myPlayer.value?.isBounty || currentBountyPlayerId.value === myPlayer.value?.playerId);

const currentBountyNickname = computed(() => {
  if (isMeBounty.value) return 'YOU';
  const bountyP = (view.value.players || []).find((p: any) => p.isBounty || p.playerId === currentBountyPlayerId.value);
  return bountyP ? bountyP.nickname : null;
});

const myCoins = computed(() => myPlayer.value?.coins ?? 0);
const myGems = computed(() => myPlayer.value?.gems ?? 0);
const myInventory = computed<string[]>(() => myPlayer.value?.inventory ?? []);
const myEquippedStaff = computed(() => myPlayer.value?.equippedStaff ?? 'plasma_staff');
const myEquippedHat = computed(() => myPlayer.value?.equippedHat ?? 'cyber_hood');
const activeQuest = computed(() => myPlayer.value?.activeQuest ?? null);

const currentStaffName = computed(() => {
  const staff = catalog.value[myEquippedStaff.value];
  return staff ? staff.name : 'Arcane Plasma Staff';
});

// 3 Switchable Ranged Weapons
interface WeaponDef {
  id: string;
  slot: number;
  name: string;
  shortName: string;
  typeDesc: string;
  icon: string;
  speed: number;
  color: number;
  cooldownMs: number;
}

const RANGED_WEAPONS: WeaponDef[] = [
  {
    id: 'plasma_staff',
    slot: 1,
    name: 'Arcane Plasma Staff',
    shortName: 'Plasma Staff',
    typeDesc: 'Twin Bolts • Rapid',
    icon: '⚡',
    speed: 46.0,
    color: 0xa855f7,
    cooldownMs: 190,
  },
  {
    id: 'mystic_longbow',
    slot: 2,
    name: 'Elven Mystic Longbow',
    shortName: 'Mystic Bow',
    typeDesc: 'Light Arrow • Precision',
    icon: '🏹',
    speed: 68.0,
    color: 0x38bdf8,
    cooldownMs: 360,
  },
  {
    id: 'void_orb',
    slot: 3,
    name: 'Eldritch Void Wand',
    shortName: 'Void Orb',
    typeDesc: 'Heavy Burst • AOE',
    icon: '🔮',
    speed: 28.0,
    color: 0xf43f5e,
    cooldownMs: 600,
  },
];

const availableRangedWeapons = computed(() => RANGED_WEAPONS);

let lastShootTime = 0;

function switchWeapon(weaponId: string) {
  sendGameAction({ type: 'equip_item', itemId: weaponId });
  if (localPlayerMesh) {
    updatePlayerWeapon(localPlayerMesh, weaponId);
  }
}

// Camera View Mode (Far 3rd person / Close shoulder / 1st person)
type CameraMode = 'far' | 'close' | 'first_person';
const cameraMode = ref<CameraMode>('far');

const cameraModeLabel = computed(() => {
  if (cameraMode.value === 'far') return 'Far View';
  if (cameraMode.value === 'close') return 'Close View';
  return '1st Person';
});

function toggleCameraMode() {
  if (cameraMode.value === 'far') {
    cameraMode.value = 'close';
  } else if (cameraMode.value === 'close') {
    cameraMode.value = 'first_person';
  } else {
    cameraMode.value = 'far';
  }
}

const activeQuestDef = computed(() => {
  if (!activeQuest.value) return null;
  for (const n of npcs.value) {
    if (n.quest && n.quest.id === activeQuest.value.id) return n.quest;
  }
  return null;
});

// Coin & Gem Deltas with Pop Animation
const coinDelta = ref<number | null>(null);
const gemDelta = ref<number | null>(null);
const floatingBannerText = ref<string | null>(null);

function triggerBanner(text: string) {
  floatingBannerText.value = text;
  setTimeout(() => {
    floatingBannerText.value = null;
  }, 2400);
}

watch(myCoins, (newVal, oldVal) => {
  if (oldVal !== undefined && newVal !== undefined && newVal > oldVal) {
    coinDelta.value = newVal - oldVal;
    setTimeout(() => {
      coinDelta.value = null;
    }, 2000);
  }
});

watch(myGems, (newVal, oldVal) => {
  if (oldVal !== undefined && newVal !== undefined && newVal > oldVal) {
    gemDelta.value = newVal - oldVal;
    setTimeout(() => {
      gemDelta.value = null;
    }, 2500);
  }
});

// --- UI Modals & Interaction Target ---
const isShopOpen = ref(false);
const shopTab = ref<'shop' | 'backpack'>('shop');
const showHelp = ref(false);
const activeDialogueNpc = ref<any | null>(null);
const dialoguePage = ref(0);

interface InteractionTarget {
  type: 'npc' | 'crystal' | 'coin';
  id: string;
  prompt: string;
  data?: any;
}

const nearbyTarget = ref<InteractionTarget | null>(null);

// --- Three.js Scene Variables ---
const canvasContainer = ref<HTMLDivElement | null>(null);

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let animationFrameId: number;

// --- Object-Pooled Projectiles (No memory churn, no dynamic point lights) ---
interface PooledProjectile {
  group: THREE.Group;
  plasmaGroup: THREE.Group;
  arrowGroup: THREE.Group;
  voidGroup: THREE.Group;
  voidTorus: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  weaponType: string;
}

const PROJECTILE_POOL_SIZE = 36;
const projectilePool: PooledProjectile[] = [];

interface DebrisParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotVx: number;
  rotVy: number;
  rotVz: number;
  life: number;
}
const activeDebris: DebrisParticle[] = [];

// Atmospheric Dust & Torches
let dustParticleSystem: THREE.Points;
const torchLights: { light: THREE.PointLight; baseIntensity: number; phase: number }[] = [];

// Local Player State & Physics
const playerState = {
  x: 0,
  y: 0,
  z: 12,
  vy: 0,
  yaw: Math.PI,
  pitch: 0,
  isGrounded: true,
  isMoving: false,
  isRunning: false,
};

const isPointerLocked = ref(false);
const invertMouseY = ref(typeof localStorage !== 'undefined' && localStorage.getItem('sinki_mouse_invert_y') === 'true');
const invertMouseX = ref(false);

const keys = {
  w: false,
  s: false,
  a: false,
  d: false,
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
  Space: false,
  Shift: false,
};

// 3D Meshes Cache & Colliders
let localPlayerMesh: THREE.Group;
const remotePlayerMeshes = new Map<string, THREE.Group>();
const harvestableMeshes = new Map<string, THREE.Group>();
const npcMeshes = new Map<string, THREE.Group>();
const treeTrunkColliders: { x: number; z: number; r: number }[] = [];
const hangingSpiders: { spider: THREE.Group; baseY: number; phase: number }[] = [];

// Cabin & Citadel Colliders
interface CabinBounds {
  cx: number;
  cz: number;
  w: number;
  d: number;
  rotY: number;
  floorY: number;
  porchMinZ: number;
  porchMaxZ: number;
}
const worldCabins: CabinBounds[] = [];

// Animated Forest Creatures
interface AnimatedBat {
  mesh: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  cx: number;
  cz: number;
  orbitR: number;
  height: number;
  speed: number;
  angle: number;
}
const animatedBats: AnimatedBat[] = [];

interface AnimatedFrog {
  mesh: THREE.Group;
  baseX: number;
  baseZ: number;
  phase: number;
}
const animatedFrogs: AnimatedFrog[] = [];

interface AnimatedWisp {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  baseY: number;
  phase: number;
}
const animatedWisps: AnimatedWisp[] = [];

// --- Dramatic Explosions & Muzzle Flash FX System (Object-Pooled, Zero GC) ---
interface ExplosionEffect {
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  sparks: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[];
  active: boolean;
  life: number;
  maxLife: number;
}
const explosionPool: ExplosionEffect[] = [];
const EXPLOSION_POOL_SIZE = 24;

let muzzleFlashMesh: THREE.Group | null = null;
let muzzleFlashTimer = 0;

// Camera Settings
const cameraTarget = new THREE.Vector3();

// --- Analytical Contoured Terrain Heightmap ---
function getTerrainHeight(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  if (dist > 88) return -4.5; // Island rim drop-off

  // 1. Flatten Central Arcane Sigil Plaza
  if (dist < 10.5) return 0.0;

  // 2. Flatten Watchtower Site (0, -25)
  if (Math.hypot(x, z - (-25)) < 9.5) return 0.2;

  // 3. Flatten Grand Citadel Site (45, -40)
  if (Math.hypot(x - 45, z - (-40)) < 22) return 0.4;

  // 4. Flatten Forest Lodge Site (-35, -20)
  if (Math.hypot(x - (-35), z - (-20)) < 13) return 0.2;

  // 5. Flatten Alchemist Lab Site (-45, 15)
  if (Math.hypot(x - (-45), z - 15) < 12) return 0.2;

  // 6. Flatten Hermit Shack Site (-15, 55)
  if (Math.hypot(x - (-15), z - 55) < 12) return 0.3;

  // Rolling forest terrain: gentle mounds and subtle hollows
  const wave1 = Math.sin(x * 0.045) * Math.cos(z * 0.045) * 1.35;
  const wave2 = Math.sin(x * 0.09 + z * 0.07) * 0.55;
  return wave1 + wave2;
}

function requestPointerLock() {
  if (canvasContainer.value) {
    canvasContainer.value.requestPointerLock();
  }
}

function handlePointerLockChange() {
  isPointerLocked.value = document.pointerLockElement === canvasContainer.value;
}

function handleMouseMove(e: MouseEvent) {
  if (document.pointerLockElement === canvasContainer.value) {
    const sensitivity = 0.0022;
    const dx = invertMouseX.value ? -e.movementX : e.movementX;
    const dy = invertMouseY.value ? -e.movementY : e.movementY;

    // Moving mouse/touchpad right turns view and aim right (matches ArrowRight)
    playerState.yaw -= dx * sensitivity;
    // Moving mouse/touchpad up (movementY < 0) increases pitch -> tilts view and aim upward
    const newPitch = (playerState.pitch || 0) - dy * sensitivity;
    playerState.pitch = Math.max(-1.12, Math.min(1.12, newPitch));
  }
}

function toggleInvertY() {
  invertMouseY.value = !invertMouseY.value;
  try {
    localStorage.setItem('sinki_mouse_invert_y', invertMouseY.value ? 'true' : 'false');
  } catch (err) {}
  triggerBanner(invertMouseY.value ? '↕ Invert Y: ON (Touchpad/Flight)' : '↕ Invert Y: OFF (Standard)');
}

// --- Initialization of Three.js Scene ---
onMounted(() => {
  initThree();
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('resize', handleResize);
  document.addEventListener('pointerlockchange', handlePointerLockChange);
  window.addEventListener('mousemove', handleMouseMove);

  sendGameAction({ type: 'move', x: 0, y: 0, z: 12, yaw: Math.PI, isMoving: false });
});

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrameId);
  window.removeEventListener('keydown', handleKeyDown);
  window.removeEventListener('keyup', handleKeyUp);
  window.removeEventListener('resize', handleResize);
  document.removeEventListener('pointerlockchange', handlePointerLockChange);
  window.removeEventListener('mousemove', handleMouseMove);
  if (renderer) {
    renderer.dispose();
  }
});

// --- Procedural Canvas Texture Generators ---
function createDetailedCoinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const cx = 128;
  const cy = 128;
  const r = 118;

  // 1. Radial Metallic Gold Base Gradient
  const grad = ctx.createRadialGradient(cx - 30, cy - 30, 15, cx, cy, r);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.35, '#facc15');
  grad.addColorStop(0.75, '#ca8a04');
  grad.addColorStop(1, '#854d0e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // 2. Milled Coin Edge Serrations (Outer Rim)
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 3;
  const numTeeth = 44;
  for (let i = 0; i < numTeeth; i++) {
    const angle = (i / numTeeth) * Math.PI * 2;
    const x1 = cx + Math.cos(angle) * (r - 10);
    const y1 = cy + Math.sin(angle) * (r - 10);
    const x2 = cx + Math.cos(angle) * (r - 2);
    const y2 = cy + Math.sin(angle) * (r - 2);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // 3. Raised Inner Bevel Rim
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 18, 0, Math.PI * 2);
  ctx.stroke();

  // 4. Center Embossed Royal Crest (Crown & Stars)
  ctx.fillStyle = 'rgba(113, 63, 18, 0.45)'; // Drop shadow
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('👑', cx + 2, cy + 4);

  ctx.fillStyle = '#fef08a';
  ctx.fillText('👑', cx, cy - 2);

  // Surrounding engraved star studs
  const starDist = 58;
  const starCount = 6;
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 16px sans-serif';
  for (let i = 0; i < starCount; i++) {
    const ang = (i / starCount) * Math.PI * 2;
    const sx = cx + Math.cos(ang) * starDist;
    const sy = cy + Math.sin(ang) * starDist;
    ctx.fillText('✦', sx, sy);
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

function createForestGroundWithPathsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // 1. Dark Mossy Forest Floor Base Loam
  ctx.fillStyle = '#101c13';
  ctx.fillRect(0, 0, 1024, 1024);

  // Organic moss & soil mottling
  for (let y = 0; y < 1024; y += 32) {
    for (let x = 0; x < 1024; x += 32) {
      const n = Math.sin(x * 0.035) * Math.cos(y * 0.035);
      const g = Math.floor(22 + n * 14 + Math.random() * 8);
      const r = Math.floor(14 + n * 6);
      const b = Math.floor(15 + n * 7);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(x, y, 32, 32);
    }
  }

  // Scattered dark foliage specks, moss clumps & fallen needles
  for (let i = 0; i < 4000; i++) {
    const rx = Math.random() * 1024;
    const ry = Math.random() * 1024;
    const rad = 2 + Math.random() * 6;
    const isMoss = Math.random() > 0.45;
    ctx.fillStyle = isMoss
      ? `rgba(${25 + Math.random() * 20}, ${45 + Math.random() * 25}, ${25 + Math.random() * 15}, 0.65)`
      : `rgba(${20 + Math.random() * 15}, ${16 + Math.random() * 10}, ${12 + Math.random() * 8}, 0.75)`;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Coordinate helper: World (wx, wz) in [-90, 90] to Canvas (cx, cy) in [0, 1024]
  const toCanvas = (wx: number, wz: number) => ({
    x: ((wx + 90) / 180) * 1024,
    y: ((wz + 90) / 180) * 1024,
  });

  // 2. Draw Winding Cobblestone Paths connecting landmarks
  // Paths:
  // Path A: Central Sigil (0, 0) -> Watchtower (0, -25)
  // Path B: Central Sigil (0, 0) -> Grand Citadel (45, -40)
  // Path C: Central Sigil (0, 0) -> Forest Lodge (-35, -20) -> Alchemist Lab (-45, 15)
  // Path D: Central Sigil (0, 0) -> Spawn (0, 12) -> Hermit Shack (-15, 55)

  const pathSegments = [
    // Center to Watchtower
    [
      { x: 0, z: 0 },
      { x: 1, z: -8 },
      { x: -1, z: -16 },
      { x: 0, z: -25 },
    ],
    // Center to Grand Citadel
    [
      { x: 0, z: 0 },
      { x: 12, z: -6 },
      { x: 24, z: -16 },
      { x: 34, z: -28 },
      { x: 45, z: -40 },
    ],
    // Center to Forest Lodge
    [
      { x: 0, z: 0 },
      { x: -12, z: -4 },
      { x: -22, z: -12 },
      { x: -35, z: -20 },
    ],
    // Forest Lodge to Alchemist Lab
    [
      { x: -35, z: -20 },
      { x: -40, z: -4 },
      { x: -45, z: 15 },
    ],
    // Center to Hermit Shack
    [
      { x: 0, z: 0 },
      { x: 0, z: 12 },
      { x: -5, z: 26 },
      { x: -10, z: 40 },
      { x: -15, z: 55 },
    ],
  ];

  // Underlay: Dirt / gravel shoulder along paths
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const seg of pathSegments) {
    ctx.beginPath();
    const start = toCanvas(seg[0].x, seg[0].z);
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < seg.length; i++) {
      const pt = toCanvas(seg[i].x, seg[i].z);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineWidth = 36;
    ctx.strokeStyle = 'rgba(28, 24, 20, 0.75)';
    ctx.stroke();
  }

  // Paved Cobblestone Ribbon on the paths
  for (const seg of pathSegments) {
    ctx.beginPath();
    const start = toCanvas(seg[0].x, seg[0].z);
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < seg.length; i++) {
      const pt = toCanvas(seg[i].x, seg[i].z);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineWidth = 26;
    ctx.strokeStyle = '#2d2e38';
    ctx.stroke();

    // Dark cobblestone block texture overlay
    ctx.lineWidth = 22;
    ctx.strokeStyle = '#383a48';
    ctx.stroke();
  }

  // Draw Cobblestones & flagstone paving stones along paths
  for (const seg of pathSegments) {
    for (let i = 0; i < seg.length - 1; i++) {
      const p1 = toCanvas(seg[i].x, seg[i].z);
      const p2 = toCanvas(seg[i + 1].x, seg[i + 1].z);
      const steps = Math.hypot(p2.x - p1.x, p2.y - p1.y) / 8;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const bx = p1.x + (p2.x - p1.x) * t + (Math.random() - 0.5) * 14;
        const by = p1.y + (p2.y - p1.y) * t + (Math.random() - 0.5) * 14;
        const shade = 48 + Math.floor(Math.random() * 28);
        ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
        ctx.fillRect(bx - 3, by - 3, 6, 6);
        ctx.strokeStyle = 'rgba(10, 10, 14, 0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 3, by - 3, 6, 6);
      }
    }
  }

  // Circular Cobblestone Courtyards for landmarks
  const courtyards = [
    { x: 0, z: 0, r: 10.5 },    // Central Sigil Plaza
    { x: 0, z: -25, r: 7.5 },   // Watchtower apron
    { x: 45, z: -40, r: 12.0 }, // Grand Citadel courtyard
    { x: -35, z: -20, r: 6.5 }, // Forest Lodge
    { x: -45, z: 15, r: 6.0 },  // Alchemist Lab
    { x: -15, z: 55, r: 5.5 },  // Hermit Shack
  ];

  for (const c of courtyards) {
    const pt = toCanvas(c.x, c.z);
    const rad = (c.r / 180) * 1024;
    ctx.fillStyle = '#2d2e38';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
    ctx.fill();

    // Circular stone paving detail
    ctx.strokeStyle = '#1a1b24';
    ctx.lineWidth = 2;
    for (let r = 8; r < rad; r += 10) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function createStoneBlockTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d2d38';
  ctx.fillRect(0, 0, 512, 512);

  const blockH = 48;
  const blockW = 96;

  for (let y = 0; y < 512; y += blockH) {
    const row = Math.floor(y / blockH);
    const offsetX = (row % 2) * (blockW / 2);
    for (let x = -blockW; x < 512 + blockW; x += blockW) {
      const bx = x + offsetX;
      const shade = 55 + Math.floor(Math.random() * 25);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 5})`;
      ctx.fillRect(bx + 2, y + 2, blockW - 4, blockH - 4);

      // Surface bevel highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.strokeRect(bx + 3, y + 3, blockW - 6, blockH - 6);
    }
  }

  ctx.strokeStyle = '#121218';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 512; y += blockH) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 8);
  return texture;
}

function createWoodPlankTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#261b12';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 42;
  for (let y = 0; y < 512; y += plankH) {
    const shade = 45 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgb(${shade + 15}, ${shade + 4}, ${shade - 10})`;
    ctx.fillRect(0, y + 2, 512, plankH - 4);

    // Wood grain streaks
    for (let i = 0; i < 24; i++) {
      const gx = Math.random() * 512;
      const gw = 60 + Math.random() * 120;
      const gAlpha = 0.08 + Math.random() * 0.12;
      ctx.fillStyle = `rgba(18, 12, 8, ${gAlpha})`;
      ctx.fillRect(gx, y + 3 + Math.random() * (plankH - 8), gw, 2);
    }

    // Plank seam shadow
    ctx.fillStyle = '#100b07';
    ctx.fillRect(0, y, 512, 3);

    // Bevel highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(0, y + 3, 512, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

function createCobwebTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  const numSpokes = 16;
  const maxR = 240;

  ctx.strokeStyle = 'rgba(240, 244, 250, 0.75)';
  ctx.lineWidth = 1.5;

  // Radial spokes
  for (let i = 0; i < numSpokes; i++) {
    const angle = (i / numSpokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
    ctx.stroke();
  }

  // Concentric spiral/arcs sagging inwards
  const rings = 9;
  ctx.lineWidth = 1.0;
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
  for (let r = 1; r <= rings; r++) {
    const radius = (r / rings) * maxR;
    ctx.beginPath();
    for (let i = 0; i <= numSpokes; i++) {
      const a1 = (i / numSpokes) * Math.PI * 2;
      const a2 = ((i + 1) / numSpokes) * Math.PI * 2;
      const x1 = cx + Math.cos(a1) * radius;
      const y1 = cy + Math.sin(a1) * radius;
      const x2 = cx + Math.cos(a2) * radius;
      const y2 = cy + Math.sin(a2) * radius;

      const midAngle = (a1 + a2) / 2;
      const sagRadius = radius * 0.88;
      const midX = cx + Math.cos(midAngle) * sagRadius;
      const midY = cy + Math.sin(midAngle) * sagRadius;

      if (i === 0) {
        ctx.moveTo(x1, y1);
      }
      ctx.quadraticCurveTo(midX, midY, x2, y2);
    }
    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

function createRunicSigilTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;

  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 230, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 205, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 4;
  for (let rot = 0; rot < 2; rot++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rot * Math.PI) / 4);
    ctx.strokeRect(-130, -130, 260, 260);
    ctx.restore();
  }

  ctx.fillStyle = '#00f0ff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const runes = ['ᚦ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᛃ', 'ᛈ', 'ᛋ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛞ', 'ᛟ'];
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const rx = cx + Math.cos(angle) * 175;
    const ry = cy + Math.sin(angle) * 175;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(runes[i], 0, 0);
    ctx.restore();
  }

  return new THREE.CanvasTexture(canvas);
}

function createShieldEmblemTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Royal Blue Gradient Background
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#1e40af');
  grad.addColorStop(0.5, '#1d4ed8');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Outer Gold Border Frame
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 20;
  ctx.strokeRect(14, 14, 484, 484);

  // Corner Rivets
  ctx.fillStyle = '#fef08a';
  [[40, 40], [472, 40], [40, 472], [472, 472]].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  // Central Golden Knight Cross
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(226, 60, 60, 392);
  ctx.fillRect(100, 180, 312, 60);

  // Heraldic Sunburst Core
  ctx.beginPath();
  ctx.arc(256, 210, 55, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.arc(256, 210, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚔', 256, 210);

  return new THREE.CanvasTexture(canvas);
}

function createGrimoirePageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Aged Parchment Paper Gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#fef3c7');
  grad.addColorStop(0.5, '#fde68a');
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Burned / aged margin border
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, 472, 472);

  // Mystic Pentacle / Arcane Seal
  ctx.strokeStyle = '#9333ea';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(140, 140, 70, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('✦', 125, 155);

  // Ancient Runic Text Lines
  ctx.fillStyle = '#451a03';
  for (let y = 80; y < 450; y += 28) {
    if (y < 230) {
      ctx.fillRect(240, y, 220, 6);
    } else {
      ctx.fillRect(50, y, 412, 6);
    }
  }

  return new THREE.CanvasTexture(canvas);
}

function createGaugeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // White enamel gauge face
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  // Brass Bezel Ring
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 14;
  ctx.stroke();

  // Red Warning Arc
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 95, -Math.PI / 4, Math.PI / 4);
  ctx.stroke();

  // Calibration Tick Marks
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 1.5 + Math.PI * 0.75;
    const x1 = 128 + Math.cos(angle) * 88;
    const y1 = 128 + Math.sin(angle) * 88;
    const x2 = 128 + Math.cos(angle) * 105;
    const y2 = 128 + Math.sin(angle) * 105;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Red Indicator Needle
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.cos(0.4) * 85, 128 + Math.sin(0.4) * 85);
  ctx.stroke();

  // Center Brass Pin
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.arc(128, 128, 14, 0, Math.PI * 2);
  ctx.fill();

  return new THREE.CanvasTexture(canvas);
}

// Camera Setting Calculator with Interior Occlusion Pull
function getCameraSettings(): { y: number; z: number } {
  if (cameraMode.value === 'first_person') {
    return { y: 1.68, z: -0.15 };
  }

  // Check if player is indoors (inside Watchtower, Grand Citadel, or Cabins)
  let isIndoors = false;
  const tdx = playerState.x - 0;
  const tdz = playerState.z - (-25);
  if (Math.hypot(tdx, tdz) < 6.8 && playerState.y < 17.0) isIndoors = true;

  // Citadel Interior (Courtyard & Great Hall)
  if (playerState.x >= 32 && playerState.x <= 58 && playerState.z >= -52 && playerState.z <= -28) {
    isIndoors = true;
  }

  // Cabins interior check
  for (const cab of worldCabins) {
    if (Math.abs(playerState.x - cab.cx) < cab.w / 2 + 0.5 && Math.abs(playerState.z - cab.cz) < cab.d / 2 + 0.5) {
      isIndoors = true;
      break;
    }
  }

  if (isIndoors) {
    // Tighten camera inside to prevent clipping outside exterior walls/roof
    return { y: 1.9, z: 2.6 };
  }

  if (cameraMode.value === 'close') {
    return { y: 2.1, z: 3.4 };
  }

  return { y: 3.2, z: 6.2 };
}

function initThree() {
  if (!canvasContainer.value) return;

  const width = canvasContainer.value.clientWidth;
  const height = canvasContainer.value.clientHeight;

  scene = new THREE.Scene();
  // Clear, bright moonlit night sky and light atmospheric fog
  scene.background = new THREE.Color(0x0a101d);
  scene.fog = new THREE.FogExp2(0x0a101d, 0.0075);

  camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 500);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  canvasContainer.value.appendChild(renderer.domElement);

  // --- Atmospheric Night Lighting: Brightened Moonlight & Forest Fill ---
  // Cool night hemisphere light (sky blue above, deep moss forest floor tone)
  const hemiLight = new THREE.HemisphereLight(0x3b82f6, 0x1e293b, 0.95);
  scene.add(hemiLight);

  // Rich ambient fill so woods are bright and clear to navigate
  const ambientLight = new THREE.AmbientLight(0x384260, 0.75);
  scene.add(ambientLight);

  // Silvery Moonlight Directional Light casting distinct, crisp shadows
  const moonLight = new THREE.DirectionalLight(0xe0f2fe, 3.4);
  moonLight.position.set(45, 65, -50);
  moonLight.target.position.set(0, 0, 0);
  scene.add(moonLight.target);

  moonLight.castShadow = true;
  moonLight.shadow.mapSize.width = 1024;
  moonLight.shadow.mapSize.height = 1024;
  moonLight.shadow.camera.near = 1.0;
  moonLight.shadow.camera.far = 220;
  moonLight.shadow.camera.left = -95;
  moonLight.shadow.camera.right = 95;
  moonLight.shadow.camera.top = 95;
  moonLight.shadow.camera.bottom = -95;
  moonLight.shadow.bias = -0.0006;
  moonLight.shadow.normalBias = 0.04;
  scene.add(moonLight);

  // Pre-allocate zero-lag projectile pool & explosions & muzzle flash
  initProjectilePool();
  initExplosionPool();
  initMuzzleFlash();

  // 3D Luminous Full Moon in Sky
  buildFullMoon();

  // Build Environment: Contoured Woods, Winding Paths, Citadels & Cabins
  buildMoonlitSpookyWoods();

  // Create Vibrant, Real Character (No black blob!)
  localPlayerMesh = createRealCharacterMesh(0x2563eb, 'You');
  scene.add(localPlayerMesh);

  // Fireflies & Spores
  initFireflies();

  // Start Animation Loop
  let lastTime = performance.now();
  const animate = (currentTime: number) => {
    animationFrameId = requestAnimationFrame(animate);
    const dt = Math.min((currentTime - lastTime) / 1000, 0.1);
    lastTime = currentTime;

    updatePhysicsAndControls(dt);
    updateProjectiles(dt);
    updateExplosions(dt);
    updateDebrisPhysics(dt);
    updateFireflies(dt, currentTime);
    updateTorchFlicker(currentTime);
    updateRemotePlayers();
    updateHarvestables(currentTime);
    updateNpcs(currentTime);
    updateAnimatedCreatures(dt, currentTime);
    checkProximities();

    // Muzzle flash timer update
    if (muzzleFlashTimer > 0) {
      muzzleFlashTimer -= dt;
      if (muzzleFlashTimer <= 0 && muzzleFlashMesh) {
        muzzleFlashMesh.visible = false;
      }
    }

    // Dynamic Sprinting Camera FOV Kick (56° base -> 63° sprint)
    const targetFov = playerState.isRunning ? 63 : 56;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.15);
      camera.updateProjectionMatrix();
    }

    // Dynamic Camera Follow with Pitch & Yaw Orbit / First Person
    const camSetting = getCameraSettings();
    const lookTargetY = cameraMode.value === 'first_person' ? playerState.y + 1.55 : playerState.y + 1.35;

    if (cameraMode.value === 'first_person') {
      if (localPlayerMesh) localPlayerMesh.visible = false;
      camera.position.set(playerState.x, lookTargetY, playerState.z);
      const lookDist = 10.0;
      const lx = playerState.x + Math.sin(playerState.yaw) * Math.cos(playerState.pitch) * lookDist;
      const ly = lookTargetY + Math.sin(playerState.pitch) * lookDist;
      const lz = playerState.z + Math.cos(playerState.yaw) * Math.cos(playerState.pitch) * lookDist;
      camera.lookAt(lx, ly, lz);
    } else {
      if (localPlayerMesh) localPlayerMesh.visible = true;
      const camDist = camSetting.z;
      const camHeight = camSetting.y;
      const horizDist = camDist * Math.cos(playerState.pitch);

      const desiredCameraPos = new THREE.Vector3(
        playerState.x - Math.sin(playerState.yaw) * horizDist,
        playerState.y + camHeight - Math.sin(playerState.pitch) * (camDist * 0.45),
        playerState.z - Math.cos(playerState.yaw) * horizDist
      );
      camera.position.lerp(desiredCameraPos, 0.2);

      const targetPos = new THREE.Vector3(
        playerState.x + Math.sin(playerState.yaw) * 4.0,
        lookTargetY + Math.sin(playerState.pitch) * 4.0,
        playerState.z + Math.cos(playerState.yaw) * 4.0
      );
      cameraTarget.lerp(targetPos, 0.25);
      camera.lookAt(cameraTarget);
    }

    renderer.render(scene, camera);
  };
  animationFrameId = requestAnimationFrame(animate);
}

// Full Moon Sphere in Sky
function buildFullMoon() {
  const moonGroup = new THREE.Group();
  moonGroup.position.set(45, 65, -60);

  const moonGeo = new THREE.SphereGeometry(7, 32, 32);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonGroup.add(moonMesh);

  // Soft Outer Glow Disc
  const glowGeo = new THREE.CircleGeometry(13, 32);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.28,
  });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.lookAt(0, 0, 0);
  moonGroup.add(glowMesh);

  scene.add(moonGroup);
}

// --- Environment: Spooky Woods, Contoured Terrain, Grand Citadel & Cabins ---
function buildMoonlitSpookyWoods() {
  // 1. Contoured Forest Ground with Winding Cobblestone Paths (64x64 segments for high performance)
  const groundGeo = new THREE.PlaneGeometry(180, 180, 64, 64);
  groundGeo.rotateX(-Math.PI / 2);

  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    pos.setY(i, getTerrainHeight(vx, vz));
  }
  groundGeo.computeVertexNormals();

  const groundTex = createForestGroundWithPathsTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.85,
    metalness: 0.1,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // Rocky Island Bedrock Cliff Skirt around outer perimeter
  const skirtGeo = new THREE.CylinderGeometry(87.5, 92, 10, 48, 1, true);
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.95,
  });
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.position.y = -5.0;
  skirt.receiveShadow = true;
  scene.add(skirt);

  // Glowing Arcane Summoning Circle at Central Plaza (0, 0)
  const sigilTex = createRunicSigilTexture();
  const sigilGeo = new THREE.CircleGeometry(10.0, 32);
  const sigilMat = new THREE.MeshStandardMaterial({
    map: sigilTex,
    transparent: true,
    opacity: 0.88,
    roughness: 0.7,
    depthWrite: false,
  });
  const sigilMesh = new THREE.Mesh(sigilGeo, sigilMat);
  sigilMesh.rotation.x = -Math.PI / 2;
  sigilMesh.position.y = 0.04;
  sigilMesh.receiveShadow = true;
  scene.add(sigilMesh);

  // Carved Timber Lantern Posts along the winding cobblestone paths
  buildPathLanternPosts();

  // Watchtower with Interior Spiral Stairs at (0, -25)
  buildStoneBlockTower();

  // 3 Enlarged Enterable Wooden Cabins (Door removed, fully furnished interior)
  worldCabins.length = 0;
  buildEnlargedEnterableCabin(-35, -20, 0.35, 'lodge');
  buildEnlargedEnterableCabin(-45, 15, -0.65, 'alchemist');
  buildEnlargedEnterableCabin(-15, 55, 2.75, 'hermit');

  // The Grand Citadel: Multi-Room Fortress at (45, -40)
  buildGrandCitadel(45, -40);

  // Giant Bioluminescent Mushrooms (4-7m tall) & Glowing Mushroom Patches
  buildMushroomGroves();

  // Spooky Woods: 110+ Trees Spaced >= 7.5m apart across 4 distinct archetypes
  buildSpookyForest();

  // Small Animated Forest Creatures (Bats, Frogs, Wisps)
  initAnimatedCreatures();
}

// --- Cobweb & Spider Helpers ---
let sharedCobwebMat: THREE.MeshStandardMaterial | null = null;
function createCobwebMesh(width: number = 2.4, height: number = 2.4): THREE.Mesh {
  if (!sharedCobwebMat) {
    sharedCobwebMat = new THREE.MeshStandardMaterial({
      map: createCobwebTexture(),
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.9,
    });
  }
  const geo = new THREE.PlaneGeometry(width, height);
  const mesh = new THREE.Mesh(geo, sharedCobwebMat);
  return mesh;
}

function createSpookySpiderMesh(scale: number = 1.0, hasThread: boolean = false): THREE.Group {
  const group = new THREE.Group();
  group.scale.set(scale, scale, scale);

  const chitinMat = new THREE.MeshStandardMaterial({
    color: 0x141417,
    roughness: 0.45,
    metalness: 0.35,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.5,
  });

  // Cephalothorax (Head/Thorax)
  const headGeo = new THREE.SphereGeometry(0.3, 10, 8);
  headGeo.scale(1.0, 0.65, 1.15);
  const head = new THREE.Mesh(headGeo, chitinMat);
  head.position.set(0, 0.22, 0.18);
  head.castShadow = true;
  group.add(head);

  // Large Bulbous Abdomen (Rear Body)
  const abdomenGeo = new THREE.SphereGeometry(0.55, 12, 10);
  abdomenGeo.scale(1.05, 0.95, 1.35);
  const abdomen = new THREE.Mesh(abdomenGeo, chitinMat);
  abdomen.position.set(0, 0.38, -0.6);
  abdomen.castShadow = true;
  group.add(abdomen);

  // Red Hourglass Marking on top/back of abdomen
  const markMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const mark1 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 3), markMat);
  mark1.position.set(0, 0.88, -0.6);
  mark1.rotation.x = -Math.PI / 2;
  group.add(mark1);
  const mark2 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 3), markMat);
  mark2.position.set(0, 0.88, -0.4);
  mark2.rotation.x = Math.PI / 2;
  group.add(mark2);

  // Glowing Crimson Spider Eyes (Cluster of 6 eyes)
  const eyePositions = [
    [-0.1, 0.3, 0.45],
    [0.1, 0.3, 0.45],
    [-0.05, 0.38, 0.46],
    [0.05, 0.38, 0.46],
    [-0.18, 0.26, 0.4],
    [0.18, 0.26, 0.4],
  ];
  eyePositions.forEach(([ex, ey, ez]) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
    eye.position.set(ex, ey, ez);
    group.add(eye);
  });

  // Chelicerae / Fangs
  const fangMat = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.2 });
  const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), fangMat);
  fangL.position.set(-0.1, 0.1, 0.48);
  fangL.rotation.x = Math.PI / 3;
  group.add(fangL);
  const fangR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), fangMat);
  fangR.position.set(0.1, 0.1, 0.48);
  fangR.rotation.x = Math.PI / 3;
  group.add(fangR);

  // 8 Multi-Jointed Creepy Bent Legs
  const legAngles = [0.55, 0.2, -0.25, -0.65];
  legAngles.forEach((ang, idx) => {
    for (const side of [-1, 1]) {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.25, 0.22, 0.1 - idx * 0.22);
      legGroup.rotation.y = side * ang;

      // Femur (Upper leg angling upward and outward)
      const femurLen = 0.55 + idx * 0.05;
      const femurGeo = new THREE.CylinderGeometry(0.035, 0.045, femurLen, 5);
      const femur = new THREE.Mesh(femurGeo, chitinMat);
      femur.position.set(side * (femurLen / 2), femurLen * 0.4, 0);
      femur.rotation.z = side * -0.85;
      femur.castShadow = true;
      legGroup.add(femur);

      // Tibia / Tarsus (Lower leg bending downward)
      const tibiaLen = 0.75 + idx * 0.08;
      const tibiaGeo = new THREE.CylinderGeometry(0.02, 0.035, tibiaLen, 5);
      const tibia = new THREE.Mesh(tibiaGeo, chitinMat);
      tibia.position.set(side * femurLen * 1.1, -tibiaLen * 0.15, 0);
      tibia.rotation.z = side * 0.75;
      tibia.castShadow = true;
      legGroup.add(tibia);

      group.add(legGroup);
    }
  });

  // Hanging Silk Thread
  if (hasThread) {
    const threadGeo = new THREE.CylinderGeometry(0.012, 0.012, 6.0, 4);
    const threadMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.75,
    });
    const thread = new THREE.Mesh(threadGeo, threadMat);
    thread.position.set(0, 3.3, -0.6);
    group.add(thread);
  }

  return group;
}

// --- Path Lantern Posts (Warm Glow Guiding Along Paths) ---
function buildPathLanternPosts() {
  const postCoords = [
    [0, -10], [0, -18],
    [12, -7], [24, -18], [34, -28],
    [-12, -5], [-24, -13],
    [-38, -6], [-44, 8],
    [0, 18], [-6, 32], [-11, 46],
  ];

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x271810, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
    transparent: true,
    opacity: 0.85,
  });

  postCoords.forEach(([px, pz]) => {
    const group = new THREE.Group();
    const groundY = getTerrainHeight(px, pz);
    group.position.set(px, groundY, pz);

    // Vertical carved timber post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.8, 6), woodMat);
    post.position.y = 1.4;
    post.castShadow = true;
    group.add(post);

    // Horizontal iron arm bracket
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5), ironMat);
    bracket.rotation.z = Math.PI / 2;
    bracket.position.set(0.25, 2.6, 0);
    group.add(bracket);

    // Hanging glowing glass lantern (emissive, zero point light cost)
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.3), glassMat);
    lantern.position.set(0.5, 2.35, 0);
    group.add(lantern);

    scene.add(group);
  });
}

// --- Enlarged Enterable Wooden Cabin (~11.5m x 9.2m, 5m Ceiling, Open Doorway) ---
function buildEnlargedEnterableCabin(x: number, z: number, rotY: number, type: 'lodge' | 'alchemist' | 'hermit') {
  const cabinGroup = new THREE.Group();
  const groundY = getTerrainHeight(x, z);
  cabinGroup.position.set(x, groundY, z);
  cabinGroup.rotation.y = rotY;

  const woodTex = createWoodPlankTexture();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
  const stoneTex = createStoneBlockTexture();
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.8 });

  const CABIN_W = 11.5;
  const CABIN_D = 9.2;
  const WALL_H = 4.2;
  const FLOOR_ELEV = 0.45;

  // 1. Raised Wooden Plank Floor Platform
  const floorGeo = new THREE.BoxGeometry(CABIN_W, FLOOR_ELEV, CABIN_D);
  const floor = new THREE.Mesh(floorGeo, woodMat);
  floor.position.set(0, FLOOR_ELEV / 2, 0);
  floor.receiveShadow = true;
  cabinGroup.add(floor);

  // 2. Solid Outer Walls with Open Doorway in Front
  // Left Wall (X = -CABIN_W / 2)
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.4, WALL_H, CABIN_D), woodMat);
  wallL.position.set(-CABIN_W / 2 + 0.2, FLOOR_ELEV + WALL_H / 2, 0);
  wallL.castShadow = true;
  wallL.receiveShadow = true;
  cabinGroup.add(wallL);

  // Right Wall (X = +CABIN_W / 2)
  const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.4, WALL_H, CABIN_D), woodMat);
  wallR.position.set(CABIN_W / 2 - 0.2, FLOOR_ELEV + WALL_H / 2, 0);
  wallR.castShadow = true;
  wallR.receiveShadow = true;
  cabinGroup.add(wallR);

  // Rear Wall (Z = -CABIN_D / 2)
  const wallRear = new THREE.Mesh(new THREE.BoxGeometry(CABIN_W, WALL_H, 0.4), woodMat);
  wallRear.position.set(0, FLOOR_ELEV + WALL_H / 2, -CABIN_D / 2 + 0.2);
  wallRear.castShadow = true;
  wallRear.receiveShadow = true;
  cabinGroup.add(wallRear);

  // Front Wall: Split into Left & Right sections leaving a wide 2.6m open doorway in center
  const frontSectionW = (CABIN_W - 2.6) / 2;
  const wallFrontL = new THREE.Mesh(new THREE.BoxGeometry(frontSectionW, WALL_H, 0.4), woodMat);
  wallFrontL.position.set(-CABIN_W / 2 + frontSectionW / 2, FLOOR_ELEV + WALL_H / 2, CABIN_D / 2 - 0.2);
  wallFrontL.castShadow = true;
  wallFrontL.receiveShadow = true;
  cabinGroup.add(wallFrontL);

  const wallFrontR = new THREE.Mesh(new THREE.BoxGeometry(frontSectionW, WALL_H, 0.4), woodMat);
  wallFrontR.position.set(CABIN_W / 2 - frontSectionW / 2, FLOOR_ELEV + WALL_H / 2, CABIN_D / 2 - 0.2);
  wallFrontR.castShadow = true;
  wallFrontR.receiveShadow = true;
  cabinGroup.add(wallFrontR);

  // Doorway Lintel over the open doorway (Leaves 3.2m open clearance below)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 0.4), woodMat);
  lintel.position.set(0, FLOOR_ELEV + 3.7, CABIN_D / 2 - 0.2);
  lintel.castShadow = true;
  cabinGroup.add(lintel);

  // 3. Wide Front Porch & Stairs
  const PORCH_D = 3.2;
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(CABIN_W, FLOOR_ELEV, PORCH_D), woodMat);
  porchDeck.position.set(0, FLOOR_ELEV / 2, CABIN_D / 2 + PORCH_D / 2);
  porchDeck.receiveShadow = true;
  cabinGroup.add(porchDeck);

  // Porch Steps leading down from porch deck to ground
  for (let s = 1; s <= 2; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.6, FLOOR_ELEV * (1 - s * 0.35), 0.7), woodMat);
    step.position.set(0, (FLOOR_ELEV * (1 - s * 0.35)) / 2, CABIN_D / 2 + PORCH_D + (s - 0.5) * 0.7);
    step.receiveShadow = true;
    cabinGroup.add(step);
  }

  // Porch Timber Pillars & Porch Awning Roof
  for (const px of [-CABIN_W / 2 + 0.4, 0, CABIN_W / 2 - 0.4]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.6, 6), woodMat);
    pillar.position.set(px, FLOOR_ELEV + 1.8, CABIN_D / 2 + PORCH_D - 0.2);
    pillar.castShadow = true;
    cabinGroup.add(pillar);
  }

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(CABIN_W + 0.6, 0.2, PORCH_D + 0.6), woodMat);
  porchRoof.position.set(0, FLOOR_ELEV + 3.8, CABIN_D / 2 + PORCH_D / 2);
  porchRoof.rotation.x = 0.12;
  porchRoof.castShadow = true;
  cabinGroup.add(porchRoof);

  // 4. Sloped Gabled Shingle Roof Over Main Cabin
  const roofW = 7.2;
  const roofD = CABIN_D + 0.8;
  const roofGeo = new THREE.BoxGeometry(roofW, 0.28, roofD);

  const roofLeft = new THREE.Mesh(roofGeo, woodMat);
  roofLeft.position.set(-3.2, FLOOR_ELEV + WALL_H + 1.25, 0);
  roofLeft.rotation.z = 0.42;
  roofLeft.castShadow = true;
  cabinGroup.add(roofLeft);

  const roofRight = new THREE.Mesh(roofGeo, woodMat);
  roofRight.position.set(3.2, FLOOR_ELEV + WALL_H + 1.25, 0);
  roofRight.rotation.z = -0.42;
  roofRight.castShadow = true;
  cabinGroup.add(roofRight);

  // 5. Stone Fireplace & Chimney built into Right Wall
  const fireBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 2.8), stoneMat);
  fireBase.position.set(CABIN_W / 2 - 0.7, FLOOR_ELEV + 1.1, -1.2);
  cabinGroup.add(fireBase);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.8, 1.4), stoneMat);
  chimney.position.set(CABIN_W / 2 - 0.5, FLOOR_ELEV + 3.6, -1.2);
  chimney.castShadow = true;
  cabinGroup.add(chimney);

  // Fireplace Hearth Glowing Embers
  const emberMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.2, 1.4),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  emberMesh.position.set(CABIN_W / 2 - 1.2, FLOOR_ELEV + 0.1, -1.2);
  cabinGroup.add(emberMesh);

  if (type === 'lodge') {
    const fireLight = new THREE.PointLight(0xf97316, 2.2, 14);
    fireLight.position.set(CABIN_W / 2 - 1.2, FLOOR_ELEV + 0.8, -1.2);
    cabinGroup.add(fireLight);
    torchLights.push({ light: fireLight, baseIntensity: 2.2, phase: Math.random() * 40 });
  }

  // 6. Furnished Interior (Spacious & Enterable)
  // Large Rustic Dining Table & 2 Benches
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.4), woodMat);
  tableTop.position.set(-1.8, FLOOR_ELEV + 0.85, 0);
  cabinGroup.add(tableTop);
  for (const tx of [-2.8, -0.8]) {
    for (const tz of [-0.55, 0.55]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 5), woodMat);
      leg.position.set(tx, FLOOR_ELEV + 0.42, tz);
      cabinGroup.add(leg);
    }
  }

  // Woven Floor Rug in front of fireplace
  const rugMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.04, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x831843, roughness: 0.9 })
  );
  rugMesh.position.set(1.4, FLOOR_ELEV + 0.02, 0);
  cabinGroup.add(rugMesh);

  // Alchemist / Apothecary Shelves along Rear Wall
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 0.6), woodMat);
  shelf.position.set(-2.4, FLOOR_ELEV + 1.8, -CABIN_D / 2 + 0.6);
  cabinGroup.add(shelf);

  // Glowing Potion Bottles on Shelves
  const potColors = [0x38bdf8, 0xa855f7, 0x10b981, 0xef4444];
  potColors.forEach((pColor, idx) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: pColor, emissive: pColor, emissiveIntensity: 1.6 })
    );
    pot.position.set(-3.6 + idx * 0.8, FLOOR_ELEV + 1.8, -CABIN_D / 2 + 0.65);
    cabinGroup.add(pot);
  });

  // Bed / Cot in the quiet corner
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.45, 1.3),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  bed.position.set(-CABIN_W / 2 + 1.6, FLOOR_ELEV + 0.25, CABIN_D / 2 - 1.4);
  cabinGroup.add(bed);

  // Hanging Iron Chandelier in center of ceiling (emissive candle disc, zero pointlight)
  const chandelier = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.85 })
  );
  chandelier.position.set(0, FLOOR_ELEV + 3.4, 0);
  cabinGroup.add(chandelier);

  const candleGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.08, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  candleGlow.position.set(0, FLOOR_ELEV + 3.35, 0);
  cabinGroup.add(candleGlow);

  scene.add(cabinGroup);

  // Register in worldCabins for interior height & wall collision
  worldCabins.push({
    cx: x,
    cz: z,
    w: CABIN_W,
    d: CABIN_D,
    rotY,
    floorY: groundY + FLOOR_ELEV,
    porchMinZ: CABIN_D / 2,
    porchMaxZ: CABIN_D / 2 + PORCH_D + 1.5,
  });
}

// --- The Grand Citadel: Multi-Room Fortress with Observation Spire at (45, -40) ---
function buildGrandCitadel(citadelX: number, citadelZ: number) {
  const citadelGroup = new THREE.Group();
  const groundY = getTerrainHeight(citadelX, citadelZ);
  citadelGroup.position.set(citadelX, groundY, citadelZ);

  const stoneTex = createStoneBlockTexture();
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.75, metalness: 0.2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x271810, roughness: 0.85 });

  // 1. Paved Citadel Courtyard Slab
  const courtW = 28;
  const courtD = 24;
  const floorGeo = new THREE.BoxGeometry(courtW, 0.6, courtD);
  const floor = new THREE.Mesh(floorGeo, stoneMat);
  floor.position.set(0, 0.3, 0);
  floor.receiveShadow = true;
  citadelGroup.add(floor);

  // 2. Thick Outer Fortress Walls (Height: 7.5m, Thickness: 1.6m)
  const WALL_H = 7.5;
  // North Outer Wall
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(courtW, WALL_H, 1.6), stoneMat);
  wallN.position.set(0, WALL_H / 2 + 0.3, -courtD / 2 + 0.8);
  wallN.castShadow = true;
  wallN.receiveShadow = true;
  citadelGroup.add(wallN);

  // East Outer Wall
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(1.6, WALL_H, courtD), stoneMat);
  wallE.position.set(courtW / 2 - 0.8, WALL_H / 2 + 0.3, 0);
  wallE.castShadow = true;
  wallE.receiveShadow = true;
  citadelGroup.add(wallE);

  // West Outer Wall
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(1.6, WALL_H, courtD), stoneMat);
  wallW.position.set(-courtW / 2 + 0.8, WALL_H / 2 + 0.3, 0);
  wallW.castShadow = true;
  wallW.receiveShadow = true;
  citadelGroup.add(wallW);

  // South Front Wall with Grand Gateway Arch (Gateway width: 4.8m)
  const frontSectionW = (courtW - 4.8) / 2;
  const wallS1 = new THREE.Mesh(new THREE.BoxGeometry(frontSectionW, WALL_H, 1.6), stoneMat);
  wallS1.position.set(-courtW / 2 + frontSectionW / 2, WALL_H / 2 + 0.3, courtD / 2 - 0.8);
  wallS1.castShadow = true;
  wallS1.receiveShadow = true;
  citadelGroup.add(wallS1);

  const wallS2 = new THREE.Mesh(new THREE.BoxGeometry(frontSectionW, WALL_H, 1.6), stoneMat);
  wallS2.position.set(courtW / 2 - frontSectionW / 2, WALL_H / 2 + 0.3, courtD / 2 - 0.8);
  wallS2.castShadow = true;
  wallS2.receiveShadow = true;
  citadelGroup.add(wallS2);

  // Gateway Arch Lintel (Passage height 5.2m clearance)
  const archLintel = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.3, 1.8), stoneMat);
  archLintel.position.set(0, 6.35, courtD / 2 - 0.8);
  archLintel.castShadow = true;
  citadelGroup.add(archLintel);

  // 3. Central Courtyard Royal Brazier
  const brazier = createTowerBrazier();
  brazier.position.set(0, 0.6, 2.0);
  citadelGroup.add(brazier);

  // 4. The Great Hall (North Chamber: Width 16m, Depth 9m, Ceiling 8m)
  const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 9), stoneMat);
  hallFloor.position.set(0, 0.75, -5.5);
  hallFloor.receiveShadow = true;
  citadelGroup.add(hallFloor);

  // Long Banquet Feast Table
  const table = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.18, 2.0), woodMat);
  table.position.set(0, 1.6, -5.5);
  citadelGroup.add(table);

  // Throne Sanctuary at Head of Hall
  const dais = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 3.2), stoneMat);
  dais.position.set(0, 1.0, -9.0);
  citadelGroup.add(dais);

  // Red Velvet Carpet Runner
  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.05, 7.5),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 })
  );
  runner.position.set(0, 0.85, -5.5);
  citadelGroup.add(runner);

  // Ornate Golden Royal Throne Chair
  const throneSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.6, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 })
  );
  throneSeat.position.set(0, 1.5, -9.0);
  citadelGroup.add(throneSeat);

  const throneBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.6, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 })
  );
  throneBack.position.set(0, 2.3, -9.4);
  citadelGroup.add(throneBack);

  // Great Hall Torches
  const torchL = createWallTorch(2.4);
  torchL.position.set(-6.5, 3.2, -5.5);
  citadelGroup.add(torchL);

  const torchR = createWallTorch(2.4);
  torchR.position.set(6.5, 3.2, -5.5);
  citadelGroup.add(torchR);

  // 5. High Square Observation Spire Tower at North-East Corner
  const spireGeo = new THREE.BoxGeometry(5.2, 22.0, 5.2);
  const spire = new THREE.Mesh(spireGeo, stoneMat);
  spire.position.set(courtW / 2 - 2.6, 11.0, -courtD / 2 + 2.6);
  spire.castShadow = true;
  spire.receiveShadow = true;
  citadelGroup.add(spire);

  // Spire Rooftop Brazier
  const spireBrazier = createTowerBrazier();
  spireBrazier.position.set(courtW / 2 - 2.6, 22.2, -courtD / 2 + 2.6);
  citadelGroup.add(spireBrazier);

  citadelGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.receiveShadow = true;
    }
  });

  scene.add(citadelGroup);
}

// --- Giant Bioluminescent Mushrooms & Glowing Mushroom Groves ---
function buildMushroomGroves() {
  const giantMushroomLocations = [
    { x: 18, z: 14, color: 0x38bdf8, scale: 1.4 },  // Azure Grove
    { x: -22, z: -38, color: 0xa855f7, scale: 1.6 }, // Violet Grove
    { x: 32, z: 28, color: 0x34d399, scale: 1.5 },   // Emerald Grove
    { x: -18, z: -48, color: 0xfacc15, scale: 1.3 }, // Amber Grove
  ];

  giantMushroomLocations.forEach((loc) => {
    const shroom = createGiantBioluminescentMushroom(loc.color, loc.scale);
    const gy = getTerrainHeight(loc.x, loc.z);
    shroom.position.set(loc.x, gy, loc.z);
    scene.add(shroom);

    // Register solid trunk collision for giant mushroom stem
    treeTrunkColliders.push({ x: loc.x, z: loc.z, r: 0.9 * loc.scale });
  });

  // Small Glowing Mushroom Patches along mossy clearings
  const patchCoords = [
    [-8, 16], [12, 6], [-16, -16], [22, -8],
    [-28, 22], [36, -14], [-38, -32], [8, 38],
  ];

  patchCoords.forEach(([px, pz], pIdx) => {
    const gy = getTerrainHeight(px, pz);
    const patchGroup = new THREE.Group();
    patchGroup.position.set(px, gy, pz);

    const colors = [0x38bdf8, 0xa855f7, 0x34d399];
    const patchColor = colors[pIdx % colors.length];

    for (let m = 0; m < 4; m++) {
      const ang = (m / 4) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 0.4 + Math.random() * 0.8;
      const shroom = createSmallGlowingMushroom(patchColor, 0.4 + Math.random() * 0.5);
      shroom.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      patchGroup.add(shroom);
    }

    scene.add(patchGroup);
  });
}

function createGiantBioluminescentMushroom(colorHex: number, scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  group.scale.set(scale, scale, scale);

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.7,
  });

  const capMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.4,
    roughness: 0.35,
  });

  // Tall curving fibrous stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 5.2, 10), stemMat);
  stem.position.y = 2.6;
  stem.rotation.z = 0.08;
  stem.castShadow = true;
  group.add(stem);

  // Large Umbrella Cap with Glowing Bioluminescence
  const cap = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
  cap.position.set(0.3, 5.1, 0);
  cap.scale.set(1.2, 0.65, 1.2);
  cap.castShadow = true;
  group.add(cap);

  // Radiating Under-Cap Gills
  const gillsMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.85,
  });
  const gills = new THREE.Mesh(new THREE.CircleGeometry(2.3, 16), gillsMat);
  gills.rotation.x = Math.PI / 2;
  gills.position.set(0.3, 5.08, 0);
  group.add(gills);

  // Glowing Cap Spots
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let s = 0; s < 8; s++) {
    const ang = (s / 8) * Math.PI * 2;
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), spotMat);
    spot.position.set(0.3 + Math.cos(ang) * 1.5, 5.65, Math.sin(ang) * 1.5);
    group.add(spot);
  }

  return group;
}

function createSmallGlowingMushroom(colorHex: number, scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  group.scale.set(scale, scale, scale);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 });
  const capMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.8,
    roughness: 0.4,
  });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.6, 6), stemMat);
  stem.position.y = 0.3;
  group.add(stem);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
  cap.position.y = 0.58;
  cap.scale.set(1.0, 0.6, 1.0);
  group.add(cap);

  return group;
}

// --- Enlarged Hollow Stone Block Tower with Interior Spiral Stairs ---
function buildStoneBlockTower() {
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0, 0, -25);

  const blockTex = createStoneBlockTexture();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: blockTex,
    roughness: 0.75,
    metalness: 0.2,
  });

  // Circular Ground Floor Slab inside the tower
  const floorGeo = new THREE.CylinderGeometry(5.6, 5.6, 0.4, 24);
  const floor = new THREE.Mesh(floorGeo, stoneMat);
  floor.position.y = 0.2;
  floor.receiveShadow = true;
  towerGroup.add(floor);

  // Outer Hollow Tower Wall Facets (16 segments around radius 6.6)
  // Each segment is 2.75 wide, 24 tall, 1.9 thick.
  // Segment 0 is the South face (z > 0 in local space) -> Turned into Grand Arched Entrance
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const sx = Math.sin(angle) * 6.6;
    const sz = Math.cos(angle) * 6.6;

    if (i === 0) {
      // South Entrance Doorway: Open archway for player access!
      // Left jamb
      const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 5.0, 2.0), stoneMat);
      leftJamb.position.set(-1.8, 2.5, 6.6);
      leftJamb.castShadow = true;
      leftJamb.receiveShadow = true;
      towerGroup.add(leftJamb);

      // Right jamb
      const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 5.0, 2.0), stoneMat);
      rightJamb.position.set(1.8, 2.5, 6.6);
      rightJamb.castShadow = true;
      rightJamb.receiveShadow = true;
      towerGroup.add(rightJamb);

      // Keystone Arch / Lintel above doorway
      const archLintel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 2.2), stoneMat);
      archLintel.position.set(0, 5.3, 6.6);
      archLintel.castShadow = true;
      archLintel.receiveShadow = true;
      towerGroup.add(archLintel);

      // Upper wall above arch (y = 6.0 to 24.0)
      const upperWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 18.0, 1.9), stoneMat);
      upperWall.position.set(0, 15.0, 6.6);
      upperWall.castShadow = true;
      upperWall.receiveShadow = true;
      towerGroup.add(upperWall);

      // Grand Entrance Torches flanking the doorway
      const torchL = createWallTorch(2.4);
      torchL.position.set(-2.1, 3.2, 7.5);
      towerGroup.add(torchL);

      const torchR = createWallTorch(2.4);
      torchR.position.set(2.1, 3.2, 7.5);
      towerGroup.add(torchR);

      // Cobweb in the entrance arch corner
      const archWeb = createCobwebMesh(1.8, 1.8);
      archWeb.position.set(-1.1, 4.3, 6.6);
      archWeb.rotation.y = 0.2;
      towerGroup.add(archWeb);

      // Creepy Spider hanging from entrance archway!
      const archSpider = createSpookySpiderMesh(0.5, true);
      archSpider.position.set(0.6, 3.2, 6.6);
      towerGroup.add(archSpider);
      hangingSpiders.push({ spider: archSpider, baseY: 3.2, phase: 0.8 });
    } else {
      // Solid Stone Wall Column
      const wallSeg = new THREE.Mesh(new THREE.BoxGeometry(2.75, 24.0, 1.9), stoneMat);
      wallSeg.position.set(sx, 12.0, sz);
      wallSeg.rotation.y = angle;
      wallSeg.castShadow = true;
      wallSeg.receiveShadow = true;
      towerGroup.add(wallSeg);

      // Add Arched Windows on certain facets
      if (i === 4 || i === 8 || i === 12) {
        const winGeo = new THREE.BoxGeometry(1.0, 2.2, 2.1);
        const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const win = new THREE.Mesh(winGeo, winMat);
        const winY = i === 8 ? 10.5 : 13.5;
        win.position.set(sx * 1.01, winY, sz * 1.01);
        win.rotation.y = angle;
        towerGroup.add(win);
      }
    }
  }

  // --- Interior Spiral Stone Staircase ---
  // 28 stone steps curving around the inner wall (radius 3.4 to 5.6)
  // Flight 1: Step 0 to 13 (Angle 0.35 to 3.2 -> elevation rises from 0.3 to 8.5)
  for (let s = 0; s < 14; s++) {
    const frac = s / 13;
    const ang = 0.35 + frac * 2.85;
    const sy = 0.3 + frac * 8.2;
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 1.1), stoneMat);
    stepMesh.position.set(Math.sin(ang) * 4.5, sy, Math.cos(ang) * 4.5);
    stepMesh.rotation.y = ang + Math.PI / 2;
    stepMesh.castShadow = true;
    stepMesh.receiveShadow = true;
    towerGroup.add(stepMesh);
  }

  // Mezzanine Platform at y = 8.5 (Balcony on North wall)
  const mez1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 2.8), stoneMat);
  mez1.position.set(0, 8.5, -4.2);
  mez1.castShadow = true;
  mez1.receiveShadow = true;
  towerGroup.add(mez1);

  const mez2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 2.8), stoneMat);
  mez2.position.set(-2.6, 8.5, -3.4);
  mez2.castShadow = true;
  mez2.receiveShadow = true;
  towerGroup.add(mez2);

  // Mezzanine Arcane Lectern with Glowing Relic
  const lectern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.45, 1.1, 8),
    new THREE.MeshStandardMaterial({ color: 0x332a45, roughness: 0.6 })
  );
  lectern.position.set(0, 9.25, -4.6);
  towerGroup.add(lectern);

  const mezCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.3, 0),
    new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 2.8 })
  );
  mezCrystal.position.set(0, 10.0, -4.6);
  towerGroup.add(mezCrystal);

  // Flight 2: Step 14 to 27 (Angle 4.2 to 6.8 -> elevation rises from 8.8 to 18.5)
  for (let s = 0; s < 14; s++) {
    const frac = s / 13;
    const ang = 4.2 + frac * 2.6;
    const sy = 8.8 + frac * 9.7;
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 1.1), stoneMat);
    stepMesh.position.set(Math.sin(ang) * 4.5, sy, Math.cos(ang) * 4.5);
    stepMesh.rotation.y = ang + Math.PI / 2;
    stepMesh.castShadow = true;
    stepMesh.receiveShadow = true;
    towerGroup.add(stepMesh);
  }

  // Rooftop Battlement Floor Platform at y = 18.5
  const roofPlatform = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 0.8, 24), stoneMat);
  roofPlatform.position.y = 18.5;
  roofPlatform.castShadow = true;
  roofPlatform.receiveShadow = true;
  towerGroup.add(roofPlatform);

  // Crenellations / Merlons along Rooftop Rim (16 teeth at y = 19.8)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 0.8), stoneMat);
    merlon.position.set(Math.sin(a) * 7.4, 19.8, Math.cos(a) * 7.4);
    merlon.rotation.y = a;
    merlon.castShadow = true;
    towerGroup.add(merlon);
  }

  // 2 Roaring Rooftop Braziers on the Battlements
  const brazier1 = createTowerBrazier();
  brazier1.position.set(-4.5, 19.0, -4.5);
  towerGroup.add(brazier1);

  const brazier2 = createTowerBrazier();
  brazier2.position.set(4.5, 19.0, 4.5);
  towerGroup.add(brazier2);

  // Interior Wall Sconce Torches along the stairs
  const intTorch1 = createWallTorch(2.2);
  intTorch1.position.set(3.8, 4.0, 3.2);
  towerGroup.add(intTorch1);

  const intTorch2 = createWallTorch(2.2);
  intTorch2.position.set(-3.8, 10.2, -3.2);
  towerGroup.add(intTorch2);

  const intTorch3 = createWallTorch(2.2);
  intTorch3.position.set(3.2, 15.5, -3.2);
  towerGroup.add(intTorch3);

  // Cobwebs in tower interior
  const webMez = createCobwebMesh(2.5, 2.5);
  webMez.position.set(-2.5, 9.8, -4.8);
  webMez.rotation.y = 0.5;
  towerGroup.add(webMez);

  const webStairs = createCobwebMesh(2.0, 2.0);
  webStairs.position.set(4.2, 3.2, 2.8);
  webStairs.rotation.x = 0.6;
  towerGroup.add(webStairs);

  // Secret Vault Wall (Cracked Runic Barrier inside North Alcove)
  const crackWall = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 3.8, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x332a45, roughness: 0.8 })
  );
  crackWall.name = 'towerSecretWall';
  crackWall.position.set(0, 1.9, -4.6);
  towerGroup.add(crackWall);

  const runeGlow = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.2, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 2.0 })
  );
  runeGlow.position.set(0, 2.0, -4.6);
  towerGroup.add(runeGlow);

  towerGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.receiveShadow = true;
    }
  });

  scene.add(towerGroup);
}

function createWallTorch(_intensity: number = 2.0): THREE.Group {
  const group = new THREE.Group();
  const bracket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.8 })
  );
  bracket.rotation.z = 0.3;
  group.add(bracket);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.5, 5),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  flame.position.set(0.1, 0.45, 0);
  group.add(flame);

  return group;
}

function createTowerBrazier(isMain: boolean = false): THREE.Group {
  const group = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.4, 0.7, 8),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.9 })
  );
  group.add(pot);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.4, 1.0, 6),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  flame.position.y = 0.65;
  group.add(flame);

  if (isMain) {
    const light = new THREE.PointLight(0xf59e0b, 3.2, 22);
    light.position.y = 1.0;
    group.add(light);
    torchLights.push({ light, baseIntensity: 3.2, phase: Math.random() * 50 });
  }

  return group;
}

// Master Shared Materials for Forest Trees (Zero duplicate material allocations)
const masterOakBarkMat = new THREE.MeshStandardMaterial({ color: 0x1f1711, roughness: 0.95 });
const masterOakLeafMat = new THREE.MeshStandardMaterial({ color: 0x142318, roughness: 0.9 });
const masterWillowBarkMat = new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 0.9 });
const masterWillowVineMat = new THREE.MeshStandardMaterial({ color: 0x1d3a24, roughness: 0.85, side: THREE.DoubleSide });
const masterDeadwoodMat = new THREE.MeshStandardMaterial({ color: 0x2d2621, roughness: 0.95 });
const masterBrambleMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.95 });
const masterSporeMat = new THREE.MeshStandardMaterial({
  color: 0xa855f7,
  emissive: 0x9333ea,
  emissiveIntensity: 2.2,
});

// --- Spooky Forest: High-Performance Spaced Trees (>= 8.5m Spacing, 4 Archetypes) ---
function buildSpookyForest() {
  treeTrunkColliders.length = 0;
  const placedTrees: { x: number; z: number }[] = [];

  function isSpotAvailable(x: number, z: number): boolean {
    const distCenter = Math.hypot(x, z);
    if (distCenter < 12.0 || distCenter > 85.0) return false;

    // Player spawn clearing (0, 12)
    if (Math.hypot(x, z - 12) < 5.5) return false;

    // Watchtower site (0, -25)
    if (Math.hypot(x, z - (-25)) < 11.5) return false;

    // Grand Citadel site (45, -40)
    if (Math.hypot(x - 45, z - (-40)) < 24.0) return false;

    // 3 Cabins sites:
    if (Math.hypot(x - (-35), z - (-20)) < 13.0) return false; // Forest Lodge
    if (Math.hypot(x - (-45), z - 15) < 13.0) return false;   // Alchemist Lab
    if (Math.hypot(x - (-15), z - 55) < 13.0) return false;   // Hermit Shack

    // NPC clearings
    if (Math.hypot(x - (-9), z - 4) < 4.0) return false;
    if (Math.hypot(x - 8, z - (-6)) < 4.0) return false;
    if (Math.hypot(x - 10, z - 8) < 4.0) return false;

    // Keep minimum 8.5m spacing from every other tree!
    for (const other of placedTrees) {
      if (Math.hypot(x - other.x, z - other.z) < 8.5) return false;
    }

    return true;
  }

  // Balanced tree distribution (48 spacious, majestic trees across the 90m world)
  const zones = [
    { radius: 16.0, count: 8, baseScale: 1.2 },
    { radius: 26.0, count: 10, baseScale: 1.4 },
    { radius: 38.0, count: 12, baseScale: 1.6 },
    { radius: 54.0, count: 14, baseScale: 1.8 },
    { radius: 72.0, count: 16, baseScale: 2.1 },
  ];

  let treeCount = 0;
  for (const zone of zones) {
    for (let i = 0; i < zone.count; i++) {
      const angle = (i / zone.count) * Math.PI * 2 + Math.sin(i * 13.7) * 0.18;
      const rJitter = zone.radius + Math.cos(i * 9.3) * 2.8;
      const tx = Math.sin(angle) * rJitter;
      const tz = Math.cos(angle) * rJitter;

      if (!isSpotAvailable(tx, tz)) continue;

      const scaleJitter = zone.baseScale + Math.sin(treeCount * 5.7) * 0.35;
      const scale = Math.max(0.9, Math.min(2.5, scaleJitter));

      // Cycle between the 4 archetypes:
      // 0: Gnarled Oak, 1: Weeping Willow, 2: Deadwood Snag, 3: Bramble Spire
      const archetype = treeCount % 4;
      let treeGroup: THREE.Group;
      let trunkR = 0.85;

      if (archetype === 0) {
        treeGroup = createGnarledOak(scale, treeCount);
        trunkR = 1.0;
      } else if (archetype === 1) {
        treeGroup = createWeepingWillow(scale, treeCount);
        trunkR = 0.75;
      } else if (archetype === 2) {
        treeGroup = createDeadwoodSnag(scale, treeCount);
        trunkR = 0.8;
      } else {
        treeGroup = createBrambleSpire(scale, treeCount);
        trunkR = 0.7;
      }

      const gy = getTerrainHeight(tx, tz);
      treeGroup.position.set(tx, gy, tz);
      treeGroup.rotation.y = treeCount * 1.6;
      scene.add(treeGroup);

      // Register solid trunk collision (player cannot walk through tree!)
      treeTrunkColliders.push({ x: tx, z: tz, r: trunkR * scale });
      placedTrees.push({ x: tx, z: tz });
      treeCount++;
    }
  }

  // Scattered Carved Jack-o'-Lanterns in the woods
  const pumpkinPositions = [
    [-6, 5], [6, 5], [-13, -2], [13, -2],
    [-15, 12], [15, 12], [0, 16], [-17, -5],
    [22, -12], [-24, 8], [4, -14], [-4, -14],
  ];

  pumpkinPositions.forEach(([px, pz]) => {
    const gy = getTerrainHeight(px, pz);
    const pumpkin = createJackOLantern();
    pumpkin.position.set(px, gy + 0.35, pz);
    scene.add(pumpkin);
  });
}

// Tree Archetype 1: Gnarled Ancient Oak
function createGnarledOak(scale: number, seed: number): THREE.Group {
  const group = new THREE.Group();
  group.scale.set(scale, scale, scale);

  // Twisted Lower Trunk (Casts Shadow)
  const trunk1 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.25, 4.2, 7), masterOakBarkMat);
  trunk1.position.y = 2.1;
  trunk1.rotation.z = 0.12;
  trunk1.castShadow = true;
  group.add(trunk1);

  // Upper Trunk (Casts Shadow)
  const trunk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 3.8, 6), masterOakBarkMat);
  trunk2.position.set(0.35, 5.2, 0);
  trunk2.rotation.z = -0.2;
  trunk2.castShadow = true;
  group.add(trunk2);

  // 3 Heavy Spreading Boughs
  const boughs = [
    { pos: [1.4, 6.8, 0.3], rot: [-0.6, 0.3, 0] },
    { pos: [-1.3, 6.6, -0.4], rot: [0.55, -0.4, 0] },
    { pos: [0, 7.8, -0.7], rot: [0, 0, -0.6] },
  ];
  boughs.forEach((b) => {
    const bough = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.38, 3.2, 5), masterOakBarkMat);
    bough.position.set(b.pos[0], b.pos[1], b.pos[2]);
    bough.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
    group.add(bough);
  });

  // Dark Mossy Foliage Canopy (receiveShadow only for high performance)
  const foliageNodes = [
    [2.4, 7.5, 0.4, 1.4],
    [-2.2, 7.2, -0.5, 1.3],
    [0, 8.8, -1.0, 1.5],
    [0.6, 9.5, 0.6, 1.6],
  ];
  foliageNodes.forEach(([fx, fy, fz, fr]) => {
    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(fr, 0), masterOakLeafMat);
    foliage.position.set(fx, fy, fz);
    group.add(foliage);
  });

  // Heavy Roots
  for (let r = 0; r < 4; r++) {
    const ang = (r / 4) * Math.PI * 2;
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.8, 5), masterOakBarkMat);
    root.position.set(Math.cos(ang) * 1.1, 0.45, Math.sin(ang) * 1.1);
    root.rotation.x = Math.sin(ang) * 0.6;
    root.rotation.z = Math.cos(ang) * 0.6;
    group.add(root);
  }

  return group;
}

// Tree Archetype 2: Weeping Willow with Cascading Leaves
function createWeepingWillow(scale: number, seed: number): THREE.Group {
  const group = new THREE.Group();
  group.scale.set(scale, scale, scale);

  // Graceful Curving Trunk (Casts Shadow)
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 7.5, 8), masterWillowBarkMat);
  trunk.position.set(0.2, 3.75, 0);
  trunk.rotation.z = 0.08;
  trunk.castShadow = true;
  group.add(trunk);

  // High Drooping Branches & Hanging Vines
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const bArm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 3.6, 5), masterWillowBarkMat);
    bArm.position.set(Math.cos(ang) * 1.8, 7.2, Math.sin(ang) * 1.8);
    bArm.rotation.x = Math.sin(ang) * 0.45;
    bArm.rotation.z = Math.cos(ang) * -0.45;
    group.add(bArm);

    const vinePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3.8), masterWillowVineMat);
    vinePlane.position.set(Math.cos(ang) * 2.4, 5.4, Math.sin(ang) * 2.4);
    vinePlane.rotation.y = ang + Math.PI / 2;
    group.add(vinePlane);
  }

  return group;
}

// Tree Archetype 3: Deadwood Snag (Ancient Lightning-Split Bare Tree)
function createDeadwoodSnag(scale: number, seed: number): THREE.Group {
  const group = new THREE.Group();
  group.scale.set(scale, scale, scale);

  // Hollow Jagged Trunk (Casts Shadow)
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 6.5, 6), masterDeadwoodMat);
  trunk.position.y = 3.25;
  trunk.rotation.z = -0.15;
  trunk.castShadow = true;
  group.add(trunk);

  // Sharp Jagged Bare Branches like Claws
  const spikes = [
    { pos: [-1.2, 4.8, 0], rot: [0, 0, 0.8] },
    { pos: [1.3, 5.5, 0.3], rot: [-0.4, 0, -0.75] },
    { pos: [-0.5, 6.8, -0.5], rot: [0.6, 0.4, 0.3] },
  ];
  spikes.forEach((s) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.8, 4), masterDeadwoodMat);
    spike.position.set(s.pos[0], s.pos[1], s.pos[2]);
    spike.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
    group.add(spike);
  });

  return group;
}

// Tree Archetype 4: Bramble Spire (Thorny Twisted Trunk with Glowing Spores)
function createBrambleSpire(scale: number, seed: number): THREE.Group {
  const group = new THREE.Group();
  group.scale.set(scale, scale, scale);

  // Twisted Thorny Spire Trunk (Casts Shadow)
  const trunk = new THREE.Mesh(new THREE.ConeGeometry(0.9, 8.5, 7), masterBrambleMat);
  trunk.position.y = 4.25;
  trunk.castShadow = true;
  group.add(trunk);

  // Thorny Bramble Vines wrapping around trunk
  for (let t = 0; t < 4; t++) {
    const ang = t * 1.5;
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.2, 5), masterBrambleMat);
    vine.position.set(Math.cos(ang) * 0.7, 1.2 + t * 1.4, Math.sin(ang) * 0.7);
    vine.rotation.z = Math.cos(ang) * 0.5;
    vine.rotation.x = Math.sin(ang) * 0.5;
    group.add(vine);

    // Glowing Fungal Spores on the bark
    const spore = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), masterSporeMat);
    spore.position.set(Math.cos(ang) * 0.8, 1.5 + t * 1.4, Math.sin(ang) * 0.8);
    group.add(spore);
  }

  return group;
}

function createJackOLantern(): THREE.Group {
  const group = new THREE.Group();

  const pumpkinMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), pumpkinMat);
  body.scale.set(1.15, 0.9, 1.15);
  body.castShadow = true;
  group.add(body);

  const faceMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const eyeL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.1, 3), faceMat);
  eyeL.position.set(-0.15, 0.08, 0.46);
  eyeL.rotation.x = Math.PI / 2;
  group.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.1, 3), faceMat);
  eyeR.position.set(0.15, 0.08, 0.46);
  eyeR.rotation.x = Math.PI / 2;
  group.add(eyeR);

  return group;
}

// --- Small Animated Forest Creatures (Bats, Frogs, Wisps) ---
function initAnimatedCreatures() {
  animatedBats.length = 0;
  animatedFrogs.length = 0;
  animatedWisps.length = 0;

  // 1. Circling Bats (4 bats circling Watchtower, 4 circling Citadel Spire)
  const batCenters = [
    { cx: 0, cz: -25, height: 14, orbitR: 8.5 },
    { cx: 0, cz: -25, height: 16.5, orbitR: 11.0 },
    { cx: 45, cz: -40, height: 21, orbitR: 9.0 },
    { cx: 45, cz: -40, height: 23.5, orbitR: 12.0 },
  ];

  batCenters.forEach((bc, idx) => {
    const batGroup = new THREE.Group();
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0x111116 });

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), bodyMat);
    body.rotation.x = Math.PI / 2;
    batGroup.add(body);

    const wingGeo = new THREE.PlaneGeometry(0.55, 0.35);
    const wingL = new THREE.Mesh(wingGeo, bodyMat);
    wingL.position.set(-0.35, 0, 0);
    batGroup.add(wingL);

    const wingR = new THREE.Mesh(wingGeo, bodyMat);
    wingR.position.set(0.35, 0, 0);
    batGroup.add(wingR);

    batGroup.position.set(bc.cx + bc.orbitR, bc.height, bc.cz);
    scene.add(batGroup);

    animatedBats.push({
      mesh: batGroup,
      wingL,
      wingR,
      cx: bc.cx,
      cz: bc.cz,
      orbitR: bc.orbitR,
      height: bc.height,
      speed: 1.2 + idx * 0.25,
      angle: (idx * Math.PI) / 2,
    });
  });

  // 2. Hopping Frogs in mossy forest clearings
  const frogLocations = [
    [-8, 8], [15, -4], [-28, 6], [8, 22],
  ];

  frogLocations.forEach(([fx, fz]) => {
    const frogGroup = new THREE.Group();
    const frogMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), frogMat);
    body.scale.set(1.0, 0.65, 1.25);
    frogGroup.add(body);

    const gy = getTerrainHeight(fx, fz);
    frogGroup.position.set(fx, gy + 0.12, fz);
    scene.add(frogGroup);

    animatedFrogs.push({
      mesh: frogGroup,
      baseX: fx,
      baseZ: fz,
      phase: Math.random() * 10,
    });
  });

  // 3. Will-o'-the-Wisps floating in the woods
  const wispLocations = [
    { x: -14, z: -10, color: 0x38bdf8 },
    { x: 22, z: 8, color: 0xa855f7 },
    { x: -26, z: 24, color: 0x34d399 },
    { x: 35, z: -18, color: 0x38bdf8 },
  ];

  wispLocations.forEach((wl) => {
    const wispGroup = new THREE.Group();
    const gy = getTerrainHeight(wl.x, wl.z);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    wispGroup.add(core);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 8),
      new THREE.MeshBasicMaterial({
        color: wl.color,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
      })
    );
    wispGroup.add(glow);

    wispGroup.position.set(wl.x, gy + 1.6, wl.z);
    scene.add(wispGroup);

    animatedWisps.push({
      group: wispGroup,
      baseX: wl.x,
      baseZ: wl.z,
      baseY: gy + 1.6,
      phase: Math.random() * 20,
    });
  });
}

function updateAnimatedCreatures(dt: number, currentTime: number) {
  // 1. Bats orbiting & flapping wings
  for (const bat of animatedBats) {
    bat.angle += bat.speed * dt;
    bat.mesh.position.x = bat.cx + Math.cos(bat.angle) * bat.orbitR;
    bat.mesh.position.z = bat.cz + Math.sin(bat.angle) * bat.orbitR;
    bat.mesh.position.y = bat.height + Math.sin(currentTime * 0.003 + bat.angle) * 0.8;
    bat.mesh.rotation.y = -bat.angle + Math.PI / 2;

    const flap = Math.sin(currentTime * 0.025) * 0.7;
    bat.wingL.rotation.z = flap;
    bat.wingR.rotation.z = -flap;
  }

  // 2. Frogs hopping
  for (const frog of animatedFrogs) {
    const t = (currentTime * 0.001 + frog.phase) % 3.5;
    if (t < 0.6) {
      // Mid-hop
      const hopProgress = t / 0.6;
      const hopY = Math.sin(hopProgress * Math.PI) * 0.55;
      const gy = getTerrainHeight(frog.baseX, frog.baseZ);
      frog.mesh.position.y = gy + 0.12 + hopY;
    } else {
      const gy = getTerrainHeight(frog.baseX, frog.baseZ);
      frog.mesh.position.y = gy + 0.12;
    }
  }

  // 3. Wisps bobbing gently
  for (const wisp of animatedWisps) {
    const t = currentTime * 0.002 + wisp.phase;
    wisp.group.position.y = wisp.baseY + Math.sin(t) * 0.45;
    wisp.group.position.x = wisp.baseX + Math.cos(t * 0.7) * 0.6;
    wisp.group.position.z = wisp.baseZ + Math.sin(t * 0.7) * 0.6;
  }
}

// --- REAL, VISIBLE CHARACTER (Vibrant Fantasy Spellblade / Wizard) ---
function createRealCharacterMesh(colorHex: number, nameText: string): THREE.Group {
  const group = new THREE.Group();

  // Subtle Hero Fill Light (Ensures player details are clear without washing out floor shadows)
  const heroLight = new THREE.PointLight(0xe0e7ff, 0.45, 3.0, 2.0);
  heroLight.position.set(0, 1.8, 0.6);
  group.add(heroLight);

  // 2. Torso with Silver-Polished Steel Cuirass (Bright & Specular)
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.2,
  });
  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.8, 0.45), armorMat);
  breastplate.position.y = 1.25;
  breastplate.castShadow = true;
  group.add(breastplate);

  // Royal Blue / Crimson Adventurer Tunic & Golden Trim
  const tunicMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 });
  const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.55, 0.6, 10), tunicMat);
  tunicSkirt.position.y = 0.7;
  tunicSkirt.castShadow = true;
  group.add(tunicSkirt);

  // Leather Utility Belt with Golden Buckle
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.12, 0.48),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
  );
  belt.position.y = 0.95;
  group.add(belt);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.16, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.1 })
  );
  buckle.position.y = 0.95;
  group.add(buckle);

  // 3. Realistic Head, Face & Hair (Clearly visible, not a black cowl!)
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.5 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), skinMat);
  head.position.y = 1.95;
  head.castShadow = true;
  group.add(head);

  // Styled Hair / Circlet
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 12), hairMat);
  hair.position.set(0, 2.05, -0.06);
  hair.scale.set(1.02, 0.9, 1.05);
  group.add(hair);

  // Expressive Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
  eyeL.position.set(-0.12, 1.96, 0.28);
  group.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
  eyeR.position.set(0.12, 1.96, 0.28);
  group.add(eyeR);

  // Silver Pauldrons / Shoulder Guards
  const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), armorMat);
  pauldronL.position.set(-0.52, 1.55, 0);
  group.add(pauldronL);

  const pauldronR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), armorMat);
  pauldronR.position.set(0.52, 1.55, 0);
  group.add(pauldronR);

  // Sculpted Arms & Leather Gauntlets
  const armL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.7, 8),
    new THREE.MeshStandardMaterial({ color: 0x92400e })
  );
  armL.position.set(-0.52, 1.15, 0);
  group.add(armL);

  const armR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.7, 8),
    new THREE.MeshStandardMaterial({ color: 0x92400e })
  );
  armR.position.set(0.52, 1.15, 0);
  group.add(armR);

  // Sculpted Legs & Steel Greaves (Boots)
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 });
  const legLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.55, 8), bootMat);
  legLeft.name = 'legLeft';
  legLeft.position.set(-0.2, 0.28, 0);
  legLeft.castShadow = true;
  group.add(legLeft);

  const legRight = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.55, 8), bootMat);
  legRight.name = 'legRight';
  legRight.position.set(0.2, 0.28, 0);
  legRight.castShadow = true;
  group.add(legRight);

  // 4. Vibrant Billowing Cloak on Back (Cyan/Blue with Gold Trim)
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const cloak = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.4), cloakMat);
  cloak.name = 'playerCloak';
  cloak.position.set(0, 1.15, -0.26);
  cloak.rotation.x = 0.12;
  cloak.castShadow = true;
  group.add(cloak);

  // 5. Weapon Anchor
  const weaponAnchor = new THREE.Group();
  weaponAnchor.name = 'weaponAnchor';
  weaponAnchor.position.set(0.56, 1.05, 0.35);
  group.add(weaponAnchor);

  updatePlayerWeapon(group, 'plasma_staff');

  // Head Anchor for Hats
  const hatAnchor = new THREE.Group();
  hatAnchor.name = 'hatAnchor';
  hatAnchor.position.set(0, 2.45, 0);
  group.add(hatAnchor);

  // Cast shadows from all player mesh components
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
    }
  });

  return group;
}

// 3 Switchable Ranged Weapon 3D Models (Arcane Plasma Staff, Mystic Longbow, Void Wand)
function updatePlayerWeapon(group: THREE.Group, weaponId: string) {
  const anchor = group.getObjectByName('weaponAnchor') as THREE.Group;
  if (!anchor) return;

  while (anchor.children.length > 0) {
    anchor.remove(anchor.children[0]);
  }

  if (weaponId === 'mystic_longbow') {
    // 🏹 Elven Mystic Longbow (Silverwood Curved Bow with Glowing Golden String)
    const bowGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.4, roughness: 0.3 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.1 });

    // Upper Bow Limb
    const upperLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.9, 6), woodMat);
    upperLimb.position.set(0.12, 0.75, 0);
    upperLimb.rotation.z = -0.32;
    bowGroup.add(upperLimb);

    // Lower Bow Limb
    const lowerLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.9, 6), woodMat);
    lowerLimb.position.set(0.12, -0.05, 0);
    lowerLimb.rotation.z = 0.32;
    bowGroup.add(lowerLimb);

    // Center Bow Grip
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.3, 8), goldMat);
    grip.position.set(0, 0.35, 0);
    bowGroup.add(grip);

    // Ethereal Glowing Bowstring
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.6, 4), stringMat);
    bowString.position.set(-0.16, 0.35, 0);
    bowGroup.add(bowString);

    anchor.add(bowGroup);
  } else if (weaponId === 'void_orb') {
    // 🔮 Eldritch Void Wand / Floating Vortex Orb
    const wandGroup = new THREE.Group();
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.3, metalness: 0.8 });

    // Obsidian Wand Shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 1.4, 8), obsidianMat);
    shaft.position.y = 0.55;
    wandGroup.add(shaft);

    // Runic Wand Tip Bracket
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.03, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.5 })
    );
    ring.position.y = 1.3;
    ring.rotation.x = Math.PI / 2;
    wandGroup.add(ring);

    // Floating Swirling Void Vortex Orb
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x00f0ff,
        emissive: 0x0284c7,
        emissiveIntensity: 2.8,
        roughness: 0.1,
      })
    );
    orb.name = 'staffCrystalTip';
    orb.position.y = 1.45;
    wandGroup.add(orb);

    anchor.add(wandGroup);
  } else {
    // ⚡ Arcane Plasma Staff (Default / plasma_staff)
    const staffGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.8, 8), woodMat);
    shaft.position.y = 0.65;
    staffGroup.add(shaft);

    const prongs = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.08, 0.35, 6, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
    );
    prongs.position.y = 1.55;
    staffGroup.add(prongs);

    const crystalTip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24),
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0xa855f7,
        emissiveIntensity: 2.6,
      })
    );
    crystalTip.name = 'staffCrystalTip';
    crystalTip.position.y = 1.72;
    staffGroup.add(crystalTip);

    anchor.add(staffGroup);
  }
}

// Fireflies & Spores
function initFireflies() {
  const count = 120;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i += 3) {
    pos[i] = (Math.random() - 0.5) * 65;
    pos[i + 1] = 0.5 + Math.random() * 8;
    pos[i + 2] = (Math.random() - 0.5) * 65;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xfde047,
    size: 0.2,
    transparent: true,
    opacity: 0.8,
  });
  dustParticleSystem = new THREE.Points(geo, mat);
  scene.add(dustParticleSystem);
}

function updateFireflies(dt: number, time: number) {
  if (dustParticleSystem) {
    const pos = dustParticleSystem.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] += Math.sin(time * 0.002 + i) * 0.01;
      pos[i] += Math.cos(time * 0.001 + i) * 0.015;
    }
    dustParticleSystem.geometry.attributes.position.needsUpdate = true;
  }

  // Bob hanging spiders gently on their silk threads
  for (const item of hangingSpiders) {
    item.spider.position.y = item.baseY + Math.sin(time * 0.0025 + item.phase) * 0.45;
    item.spider.rotation.y += Math.sin(time * 0.001 + item.phase) * 0.008;
  }
}

function updateTorchFlicker(time: number) {
  torchLights.forEach((t) => {
    const flicker = Math.sin(time * 0.015 + t.phase) * 0.3 + Math.cos(time * 0.03 + t.phase * 2) * 0.15;
    t.light.intensity = t.baseIntensity + flicker;
  });
}

// Physics Debris
function spawnWallDebris(x: number, y: number, z: number) {
  const debrisGeo = new THREE.DodecahedronGeometry(0.35, 0);
  const debrisMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });

  for (let i = 0; i < 18; i++) {
    const mesh = new THREE.Mesh(debrisGeo, debrisMat);
    mesh.position.set(
      x + (Math.random() - 0.5) * 2.5,
      y + (Math.random() - 0.5) * 2.0,
      z + (Math.random() - 0.5) * 1.0
    );
    mesh.castShadow = true;
    scene.add(mesh);

    activeDebris.push({
      mesh,
      vx: (Math.random() - 0.5) * 12,
      vy: 4 + Math.random() * 8,
      vz: (Math.random() - 0.5) * 12,
      rotVx: Math.random() * 10,
      rotVy: Math.random() * 10,
      rotVz: Math.random() * 10,
      life: 3.5,
    });
  }
}

function updateDebrisPhysics(dt: number) {
  for (let i = activeDebris.length - 1; i >= 0; i--) {
    const d = activeDebris[i];
    d.life -= dt;

    d.vy -= 22 * dt;
    d.mesh.position.x += d.vx * dt;
    d.mesh.position.y += d.vy * dt;
    d.mesh.position.z += d.vz * dt;

    d.mesh.rotation.x += d.rotVx * dt;
    d.mesh.rotation.y += d.rotVy * dt;

    if (d.mesh.position.y <= 0.18) {
      d.mesh.position.y = 0.18;
      d.vy = -d.vy * 0.35;
      d.vx *= 0.6;
      d.vz *= 0.6;
    }

    if (d.life <= 0) {
      scene.remove(d.mesh);
      activeDebris.splice(i, 1);
    }
  }
}

// --- Locomotion, Stairs & Environment Collision Physics ---
let lastServerSyncTime = 0;

function getTargetFloorHeight(px: number, pz: number, currentY: number): number {
  // 1. Cabins Porch & Interior Floor Height
  for (const cab of worldCabins) {
    // Transform player position into cabin local coordinates
    const dx = px - cab.cx;
    const dz = pz - cab.cz;
    const cosA = Math.cos(-cab.rotY);
    const sinA = Math.sin(-cab.rotY);
    const lx = dx * cosA - dz * sinA;
    const lz = dx * sinA + dz * cosA;

    // Inside cabin walls
    if (Math.abs(lx) <= cab.w / 2 && Math.abs(lz) <= cab.d / 2) {
      return cab.floorY;
    }
    // On front porch
    if (Math.abs(lx) <= cab.w / 2 && lz >= cab.d / 2 && lz <= cab.porchMaxZ) {
      if (lz > cab.porchMaxZ - 0.7) {
        return cab.floorY - 0.22; // Porch step
      }
      return cab.floorY;
    }
  }

  // 2. Grand Citadel Courtyard & Great Hall & Spire
  const cdx = px - 45;
  const cdz = pz - (-40);
  if (Math.abs(cdx) <= 14.0 && Math.abs(cdz) <= 12.0) {
    const citadelBaseY = getTerrainHeight(45, -40);
    // Observation Spire rooftop (x: [8.8, 14.0], z: [-14.6, -9.4])
    if (cdx >= 8.8 && cdx <= 14.0 && cdz >= -14.6 && cdz <= -9.4 && currentY >= 20.0) {
      return citadelBaseY + 22.0;
    }
    // Great Hall Dais
    if (Math.abs(cdx) <= 2.1 && cdz >= -10.6 && cdz <= -7.4) {
      return citadelBaseY + 1.45;
    }
    // Great Hall Chamber
    if (Math.abs(cdx) <= 8.0 && cdz <= -1.0) {
      return citadelBaseY + 0.75;
    }
    // Courtyard slab
    return citadelBaseY + 0.3;
  }

  // 3. Stone Watchtower Interior & Spiral Stairs
  const TOWER_X = 0;
  const TOWER_Z = -25;
  const tdx = px - TOWER_X;
  const tdz = pz - TOWER_Z;
  const tDist = Math.hypot(tdx, tdz);
  const towerBaseY = getTerrainHeight(0, -25);

  if (tDist <= 8.0) {
    // Rooftop Battlements (radius <= 7.4, elevation >= 17.0)
    if (currentY >= towerBaseY + 17.0 && tDist <= 7.4) {
      return towerBaseY + 18.8;
    }

    let angle = Math.atan2(tdx, tdz);
    if (angle < 0) angle += Math.PI * 2;

    // Mezzanine Landing at y = 8.5 (North arc)
    if (currentY >= towerBaseY + 7.0 && currentY < towerBaseY + 17.0) {
      if (angle >= 2.7 && angle <= 4.3 && tDist >= 2.2 && tDist <= 5.6) {
        return towerBaseY + 8.5;
      }
      let upperAngle = angle;
      if (upperAngle < 1.0) upperAngle += Math.PI * 2;
      if (upperAngle >= 4.2 && upperAngle <= 6.8 && tDist >= 3.2 && tDist <= 5.6) {
        const t = (upperAngle - 4.2) / (6.8 - 4.2);
        return towerBaseY + 8.5 + t * 10.0;
      }
    }

    // Lower Flight 1: climbs 0 to 8.5
    if (currentY < towerBaseY + 9.5) {
      if (angle >= 0.35 && angle <= 2.85 && tDist >= 3.2 && tDist <= 5.6) {
        const t = (angle - 0.35) / (2.85 - 0.35);
        return towerBaseY + t * 8.5;
      }
    }

    return towerBaseY + 0.2;
  }

  // 4. Default Contoured Forest Terrain
  return getTerrainHeight(px, pz);
}

function resolveEnvironmentCollisions(oldX: number, oldZ: number) {
  // 1. Tower Outer Wall Collision
  const TOWER_X = 0;
  const TOWER_Z = -25;
  const dx = playerState.x - TOWER_X;
  const dz = playerState.z - TOWER_Z;
  const tDist = Math.hypot(dx, dz);

  const inTowerDoorway = Math.abs(playerState.x) < 1.7 && playerState.z >= -21.0 && playerState.z <= -16.5;

  if (playerState.y < getTerrainHeight(0, -25) + 17.2) {
    if (tDist < 7.6 && tDist >= 5.55) {
      if (!inTowerDoorway) {
        const oldDist = Math.hypot(oldX - TOWER_X, oldZ - TOWER_Z);
        const ang = Math.atan2(dx, dz);
        if (oldDist <= 5.55) {
          playerState.x = TOWER_X + Math.sin(ang) * 5.5;
          playerState.z = TOWER_Z + Math.cos(ang) * 5.5;
        } else {
          playerState.x = TOWER_X + Math.sin(ang) * 7.65;
          playerState.z = TOWER_Z + Math.cos(ang) * 7.65;
        }
      }
    }
  } else {
    // Rooftop battlements boundary
    if (tDist > 6.85) {
      const ang = Math.atan2(dx, dz);
      playerState.x = TOWER_X + Math.sin(ang) * 6.85;
      playerState.z = TOWER_Z + Math.cos(ang) * 6.85;
    }
  }

  // 2. Cabins Collision (Solid outer walls except for open doorway in front)
  for (const cab of worldCabins) {
    const cdx = playerState.x - cab.cx;
    const cdz = playerState.z - cab.cz;
    const cosA = Math.cos(-cab.rotY);
    const sinA = Math.sin(-cab.rotY);
    let lx = cdx * cosA - cdz * sinA;
    let lz = cdx * sinA + cdz * cosA;

    const halfW = cab.w / 2;
    const halfD = cab.d / 2;

    // Check if player is near or inside the cabin perimeter
    if (Math.abs(lx) < halfW + 0.3 && Math.abs(lz) < halfD + 0.3) {
      const inFrontDoorway = Math.abs(lx) < 1.3 && lz > halfD - 0.8;
      if (!inFrontDoorway) {
        // Resolve collision against 4 walls
        const dL = Math.abs(lx - (-halfW));
        const dR = Math.abs(lx - halfW);
        const dBack = Math.abs(lz - (-halfD));
        const dFront = Math.abs(lz - halfD);
        const minD = Math.min(dL, dR, dBack, dFront);

        if (minD === dL) lx = -halfW - 0.35;
        else if (minD === dR) lx = halfW + 0.35;
        else if (minD === dBack) lz = -halfD - 0.35;
        else lz = halfD + 0.35;

        const revCos = Math.cos(cab.rotY);
        const revSin = Math.sin(cab.rotY);
        playerState.x = cab.cx + (lx * revCos - lz * revSin);
        playerState.z = cab.cz + (lx * revSin + lz * revCos);
      }
    }
  }

  // 3. Grand Citadel Outer Walls & Spire Collision
  const cdx = playerState.x - 45;
  const cdz = playerState.z - (-40);
  if (Math.abs(cdx) < 15.5 && Math.abs(cdz) < 13.5) {
    const inCitadelGate = Math.abs(cdx) < 2.4 && cdz > 9.5;
    if (!inCitadelGate) {
      if (Math.abs(cdx) > 13.0 && Math.abs(cdx) < 15.2) {
        playerState.x = 45 + Math.sign(cdx) * (Math.abs(cdx) > 14.1 ? 15.2 : 12.8);
      }
      if (Math.abs(cdz) > 11.0 && Math.abs(cdz) < 13.2) {
        playerState.z = -40 + Math.sign(cdz) * (Math.abs(cdz) > 12.1 ? 13.2 : 10.8);
      }
    }
  }

  // 4. Solid Tree Trunk Colliders (All 110+ trees)
  for (const trunk of treeTrunkColliders) {
    const tdx = playerState.x - trunk.x;
    const tdz = playerState.z - trunk.z;
    const dist = Math.hypot(tdx, tdz);
    const minDist = trunk.r + 0.45;
    if (dist < minDist && dist > 0.001) {
      playerState.x = trunk.x + (tdx / dist) * minDist;
      playerState.z = trunk.z + (tdz / dist) * minDist;
    }
  }
}

function updatePhysicsAndControls(dt: number) {
  // Arrow keys for looking around in 3D (keyboard / trackpad players without mouse lock)
  const arrowLookYawSpeed = 2.4; // radians per second
  const arrowLookPitchSpeed = 2.0;

  if (keys.ArrowLeft) {
    playerState.yaw += arrowLookYawSpeed * dt;
  }
  if (keys.ArrowRight) {
    playerState.yaw -= arrowLookYawSpeed * dt;
  }
  if (keys.ArrowUp) {
    playerState.pitch = Math.min(1.12, (playerState.pitch || 0) + arrowLookPitchSpeed * dt);
  }
  if (keys.ArrowDown) {
    playerState.pitch = Math.max(-1.12, (playerState.pitch || 0) - arrowLookPitchSpeed * dt);
  }

  let moveZ = 0; // forward / backward (W / S)
  let moveX = 0; // strafe left / right (A / D)

  if (keys.w) moveZ += 1;
  if (keys.s) moveZ -= 1;
  if (keys.d) moveX += 1;
  if (keys.a) moveX -= 1;

  playerState.isMoving = moveZ !== 0 || moveX !== 0;
  playerState.isRunning = playerState.isMoving && keys.Shift;

  const speedMult = myPlayer.value?.speedMultiplier || 1.0;
  const jumpMult = myPlayer.value?.jumpMultiplier || 1.0;
  const sprintMult = playerState.isRunning ? 1.85 : 1.0;
  const speed = 7.5 * speedMult * sprintMult;

  const oldX = playerState.x;
  const oldZ = playerState.z;

  if (playerState.isMoving) {
    // Forward vector in horizontal plane
    const fwdX = Math.sin(playerState.yaw);
    const fwdZ = Math.cos(playerState.yaw);
    // Right (strafe) vector perpendicular to forward
    const rightX = Math.cos(playerState.yaw);
    const rightZ = -Math.sin(playerState.yaw);

    let dirX = fwdX * moveZ + rightX * moveX;
    let dirZ = fwdZ * moveZ + rightZ * moveX;
    const len = Math.hypot(dirX, dirZ);
    if (len > 0.001) {
      dirX /= len;
      dirZ /= len;
      playerState.x += dirX * speed * dt;
      playerState.z += dirZ * speed * dt;
    }
  }

  const maxRadius = 88;
  const distFromCenter = Math.sqrt(playerState.x * playerState.x + playerState.z * playerState.z);
  if (distFromCenter > maxRadius) {
    playerState.x = (playerState.x / distFromCenter) * maxRadius;
    playerState.z = (playerState.z / distFromCenter) * maxRadius;
  }

  // Resolve Environment Collision (Tower walls, Cabin walls, Tree trunks)
  resolveEnvironmentCollisions(oldX, oldZ);

  // Target floor elevation (Ground, Cabin Porch, or Tower Spiral Steps & Battlements)
  const targetFloorY = getTargetFloorHeight(playerState.x, playerState.z, playerState.y);

  if (playerState.isGrounded) {
    if (playerState.y < targetFloorY) {
      playerState.y = targetFloorY;
      playerState.vy = 0;
    } else if (playerState.y - targetFloorY < 0.65) {
      playerState.y = targetFloorY;
      playerState.vy = 0;
    } else {
      playerState.isGrounded = false;
    }
  }

  // Gravity & Jumping
  if (!playerState.isGrounded) {
    playerState.vy -= 22.0 * dt;
    playerState.y += playerState.vy * dt;

    if (playerState.y <= targetFloorY) {
      playerState.y = targetFloorY;
      playerState.vy = 0;
      playerState.isGrounded = true;
    }
  } else if (keys.Space) {
    triggerJump();
  }

  // Steam Vent Geyser launch
  const ventNode = harvestables.value.find((h) => h.type === 'steam_vent');
  if (ventNode) {
    const dx = playerState.x - ventNode.x;
    const dz = playerState.z - ventNode.z;
    if (Math.sqrt(dx * dx + dz * dz) < 2.0 && playerState.y < 0.8) {
      playerState.vy = 20.0 * jumpMult;
      playerState.isGrounded = false;
      triggerBanner('💨 FOREST GEYSER LAUNCH!');
    }
  }

  // Update Player Mesh Position & Animated Strides
  if (localPlayerMesh) {
    localPlayerMesh.position.set(playerState.x, playerState.y, playerState.z);
    localPlayerMesh.rotation.y = playerState.yaw;

    // Cloak Flapping with Motion
    const cloak = localPlayerMesh.getObjectByName('playerCloak');
    if (cloak) {
      const flapSpeed = playerState.isRunning ? 0.026 : 0.015;
      const flapAmp = playerState.isRunning ? 0.45 : 0.25;
      const flap = playerState.isMoving ? Math.sin(performance.now() * flapSpeed) * flapAmp + 0.4 : 0.12;
      cloak.rotation.x = flap;
    }

    // Leg swings
    const legLeft = localPlayerMesh.getObjectByName('legLeft');
    const legRight = localPlayerMesh.getObjectByName('legRight');
    if (legLeft && legRight) {
      if (playerState.isMoving) {
        const strideSpeed = playerState.isRunning ? 0.022 : 0.012;
        const strideAmp = playerState.isRunning ? 0.65 : 0.45;
        const swing = Math.sin(performance.now() * strideSpeed) * strideAmp;
        legLeft.rotation.x = swing;
        legRight.rotation.x = -swing;
      } else {
        legLeft.rotation.x = 0;
        legRight.rotation.x = 0;
      }
    }

    // Staff tip crystal rotation
    const staffTip = localPlayerMesh.getObjectByName('staffCrystalTip');
    if (staffTip) {
      staffTip.rotation.y += 0.05;
    }
  }

  // Sync to Colyseus Server at 15Hz
  const now = performance.now();
  if (now - lastServerSyncTime > 65) {
    lastServerSyncTime = now;
    sendGameAction({
      type: 'move',
      x: parseFloat(playerState.x.toFixed(2)),
      y: parseFloat(playerState.y.toFixed(2)),
      z: parseFloat(playerState.z.toFixed(2)),
      yaw: parseFloat(playerState.yaw.toFixed(2)),
      isMoving: playerState.isMoving,
    });
  }
}

function triggerJump() {
  if (playerState.isGrounded) {
    const jumpMult = myPlayer.value?.jumpMultiplier || 1.0;
    playerState.vy = 9.5 * jumpMult;
    playerState.isGrounded = false;
  }
}

// --- Explosions Pool System (Zero Allocations, Distinct FX Per Weapon) ---
function initExplosionPool() {
  explosionPool.length = 0;
  const poolContainer = new THREE.Group();
  poolContainer.name = 'explosionPoolContainer';
  scene.add(poolContainer);

  const ringGeo = new THREE.RingGeometry(0.2, 0.45, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const coreGeo = new THREE.SphereGeometry(0.4, 10, 10);
  const sparkGeo = new THREE.SphereGeometry(0.07, 4, 4);

  for (let i = 0; i < EXPLOSION_POOL_SIZE; i++) {
    const group = new THREE.Group();
    group.visible = false;

    // Shockwave ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    group.add(ringMesh);

    // Core explosion flash sphere
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    group.add(coreMesh);

    // Sparks
    const sparks: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    for (let s = 0; s < 10; s++) {
      const sparkMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
      });
      const sparkMesh = new THREE.Mesh(sparkGeo, sparkMat);
      group.add(sparkMesh);
      sparks.push({ mesh: sparkMesh, vx: 0, vy: 0, vz: 0 });
    }

    poolContainer.add(group);
    explosionPool.push({
      group,
      ringMesh,
      coreMesh,
      sparks,
      active: false,
      life: 0,
      maxLife: 0.45,
    });
  }
}

function triggerExplosion(x: number, y: number, z: number, weaponType: string) {
  const exp = explosionPool.find((e) => !e.active);
  if (!exp) return;

  exp.group.position.set(x, y, z);
  exp.group.visible = true;
  exp.active = true;
  exp.life = 0.45;
  exp.maxLife = 0.45;

  let mainColor = 0x38bdf8;
  let coreColor = 0xe0f2fe;

  if (weaponType === 'mystic_longbow') {
    mainColor = 0x10b981;
    coreColor = 0xd1fae5;
  } else if (weaponType === 'void_orb') {
    mainColor = 0xa855f7;
    coreColor = 0xf3e8ff;
  }

  (exp.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(mainColor);
  (exp.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(coreColor);
  exp.ringMesh.scale.set(1, 1, 1);
  exp.coreMesh.scale.set(1, 1, 1);

  // Scatter sparks
  for (let s = 0; s < exp.sparks.length; s++) {
    const sp = exp.sparks[s];
    (sp.mesh.material as THREE.MeshBasicMaterial).color.setHex(mainColor);
    sp.mesh.position.set(0, 0, 0);
    const ang = (s / exp.sparks.length) * Math.PI * 2 + Math.random() * 0.4;
    const spd = 6.0 + Math.random() * 8.0;
    sp.vx = Math.cos(ang) * spd;
    sp.vy = 2.0 + Math.random() * 7.0;
    sp.vz = Math.sin(ang) * spd;
  }
}

function updateExplosions(dt: number) {
  for (let i = 0; i < explosionPool.length; i++) {
    const exp = explosionPool[i];
    if (!exp.active) continue;

    exp.life -= dt;
    if (exp.life <= 0) {
      exp.active = false;
      exp.group.visible = false;
      continue;
    }

    const progress = 1 - exp.life / exp.maxLife; // 0 to 1
    const alpha = Math.max(0, 1 - progress);

    // Expand shockwave ring
    const ringScale = 1 + progress * 7.0;
    exp.ringMesh.scale.set(ringScale, ringScale, ringScale);
    (exp.ringMesh.material as THREE.MeshBasicMaterial).opacity = alpha * 0.85;

    // Core flash bubble expands then contracts
    const coreScale = 1 + Math.sin(progress * Math.PI) * 2.2;
    exp.coreMesh.scale.set(coreScale, coreScale, coreScale);
    (exp.coreMesh.material as THREE.MeshBasicMaterial).opacity = alpha;

    // Update sparks
    for (let s = 0; s < exp.sparks.length; s++) {
      const sp = exp.sparks[s];
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      sp.vy -= 16.0 * dt; // gravity
      (sp.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
    }
  }
}

// --- Muzzle Flash System ---
function initMuzzleFlash() {
  muzzleFlashMesh = new THREE.Group();
  muzzleFlashMesh.visible = false;

  const sphereGeo = new THREE.SphereGeometry(0.35, 8, 8);
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
  const sphere = new THREE.Mesh(sphereGeo, flashMat);
  muzzleFlashMesh.add(sphere);

  const ringGeo = new THREE.RingGeometry(0.1, 0.45, 12);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  muzzleFlashMesh.add(ring);

  scene.add(muzzleFlashMesh);
}

function triggerMuzzleFlash(weaponType: string) {
  if (!muzzleFlashMesh) return;
  const dirX = Math.sin(playerState.yaw) * Math.cos(playerState.pitch);
  const dirY = Math.sin(playerState.pitch);
  const dirZ = Math.cos(playerState.yaw) * Math.cos(playerState.pitch);

  muzzleFlashMesh.position.set(
    playerState.x + dirX * 1.1,
    playerState.y + 1.45 + dirY * 1.1,
    playerState.z + dirZ * 1.1
  );

  let col = 0x38bdf8;
  if (weaponType === 'mystic_longbow') col = 0x10b981;
  else if (weaponType === 'void_orb') col = 0xa855f7;

  ((muzzleFlashMesh.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(col);
  muzzleFlashMesh.visible = true;
  muzzleFlashMesh.scale.set(1.4, 1.4, 1.4);
  muzzleFlashTimer = 0.09;
}

// --- 3 Distinct Object-Pooled Weapons (Plasma Bolt, Mystic Arrow, Void Singularity) ---
function initProjectilePool() {
  projectilePool.length = 0;
  const poolContainer = new THREE.Group();
  poolContainer.name = 'projectilePoolContainer';
  scene.add(poolContainer);

  for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
    const group = new THREE.Group();
    group.visible = false;

    // 1. Plasma Staff Bolt (Dual Cyan Plasma Streamer)
    const plasmaGroup = new THREE.Group();
    const pCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    pCore.geometry.rotateX(Math.PI / 2);
    plasmaGroup.add(pCore);

    const pGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1.6, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending })
    );
    pGlow.geometry.rotateX(Math.PI / 2);
    plasmaGroup.add(pGlow);

    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    pHead.position.set(0, 0, 0.7);
    plasmaGroup.add(pHead);
    group.add(plasmaGroup);

    // 2. Mystic Bow Arrow (3D Emerald Shaft + Crystal Point + 3 Fins)
    const arrowGroup = new THREE.Group();
    const arrowShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6),
      new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.6 })
    );
    arrowShaft.geometry.rotateX(Math.PI / 2);
    arrowGroup.add(arrowShaft);

    const arrowHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.45, 5),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    arrowHead.geometry.rotateX(Math.PI / 2);
    arrowHead.position.set(0, 0, 0.85);
    arrowGroup.add(arrowHead);

    for (let f = 0; f < 3; f++) {
      const fAngle = (f / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(
        new THREE.PlaneGeometry(0.12, 0.32),
        new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
      );
      fin.position.set(Math.cos(fAngle) * 0.08, Math.sin(fAngle) * 0.08, -0.55);
      fin.rotation.z = fAngle;
      arrowGroup.add(fin);
    }
    group.add(arrowGroup);

    // 3. Void Wand Singularity (Black Matter Sphere + Orbiting Magenta Accretion Torus)
    const voidGroup = new THREE.Group();
    const voidCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x050510 })
    );
    voidGroup.add(voidCore);

    const voidTorus = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.08, 8, 16),
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    voidGroup.add(voidTorus);

    const voidAura = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
    );
    voidGroup.add(voidAura);
    group.add(voidGroup);

    poolContainer.add(group);

    projectilePool.push({
      group,
      plasmaGroup,
      arrowGroup,
      voidGroup,
      voidTorus,
      active: false,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      weaponType: 'plasma_staff',
    });
  }
}

function triggerStaffBlast() {
  const p = projectilePool.find((proj) => !proj.active);
  if (!p) return; // Pool full, avoid lag

  const weaponId = myEquippedStaff.value || 'plasma_staff';
  p.weaponType = weaponId;

  // Toggle visible visual group for active weapon
  p.plasmaGroup.visible = (weaponId === 'plasma_staff');
  p.arrowGroup.visible = (weaponId === 'mystic_longbow');
  p.voidGroup.visible = (weaponId === 'void_orb');

  let speed = 42.0;
  if (weaponId === 'mystic_longbow') speed = 55.0; // High speed piercing arrow
  else if (weaponId === 'void_orb') speed = 28.0;  // Heavy cosmic singularity

  // 3D Direction Vector calculated from player yaw and pitch (aims exactly where crosshair points!)
  const dirX = Math.sin(playerState.yaw) * Math.cos(playerState.pitch);
  const dirY = Math.sin(playerState.pitch);
  const dirZ = Math.cos(playerState.yaw) * Math.cos(playerState.pitch);

  p.group.position.set(
    playerState.x + dirX * 1.0,
    playerState.y + 1.45 + dirY * 1.0,
    playerState.z + dirZ * 1.0
  );
  p.group.rotation.set(-playerState.pitch, playerState.yaw, 0);

  p.vx = dirX * speed;
  p.vy = dirY * speed;
  p.vz = dirZ * speed;
  p.life = 1.8;
  p.active = true;
  p.group.visible = true;

  // Dramatic Muzzle Flash
  triggerMuzzleFlash(weaponId);
}

function updateProjectiles(dt: number) {
  for (let i = 0; i < projectilePool.length; i++) {
    const p = projectilePool[i];
    if (!p.active) continue;

    p.life -= dt;
    if (p.life <= 0) {
      triggerExplosion(p.group.position.x, p.group.position.y, p.group.position.z, p.weaponType);
      p.active = false;
      p.group.visible = false;
      continue;
    }

    p.group.position.x += p.vx * dt;
    p.group.position.y += p.vy * dt;
    p.group.position.z += p.vz * dt;

    // Void orb torus rotation animation
    if (p.weaponType === 'void_orb') {
      p.voidTorus.rotation.z += 9.0 * dt;
      p.voidTorus.rotation.x += 4.5 * dt;
    }

    let hit = false;

    // Check Ground / Terrain Collision
    const groundY = getTerrainHeight(p.group.position.x, p.group.position.z);
    if (p.group.position.y <= groundY + 0.15) {
      hit = true;
      triggerExplosion(p.group.position.x, groundY + 0.2, p.group.position.z, p.weaponType);
    }

    // 1. Check Targets & Tower Secret Wall
    if (!hit) {
      for (const h of harvestables.value) {
        if (!h.active) continue;

        if (h.type === 'target_drone') {
          const dx = p.group.position.x - h.x;
          const dy = p.group.position.y - h.y;
          const dz = p.group.position.z - h.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

          if (dist < 2.0) {
            hit = true;
            sendGameAction({ type: 'shoot_target', targetId: h.id });
            triggerExplosion(h.x, h.y, h.z, p.weaponType);
            spawnWallDebris(h.x, h.y, h.z);
            triggerBanner(`🎯 TARGET SHATTERED! +${h.coinsReward} COINS!`);
            break;
          }
        } else if (h.type === 'secret_wall') {
          const dx = p.group.position.x - h.x;
          const dy = p.group.position.y - h.y;
          const dz = p.group.position.z - h.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

          if (dist < 2.8) {
            hit = true;
            sendGameAction({ type: 'shoot_target', targetId: h.id });
            triggerExplosion(h.x, h.y, h.z, p.weaponType);
            spawnWallDebris(h.x, h.y, h.z);
            triggerBanner('💥 TOWER VAULT FRACTURED!');
            break;
          }
        }
      }
    }

    // 2. Check Remote Players for Bounty Tag
    if (!hit) {
      for (const other of otherPlayers.value) {
        if (other.isBounty || other.playerId === currentBountyPlayerId.value) {
          const dx = p.group.position.x - other.x;
          const dy = p.group.position.y - (other.y + 1.2);
          const dz = p.group.position.z - other.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

          if (dist < 2.2) {
            hit = true;
            sendGameAction({ type: 'tag_bounty', targetPlayerId: other.playerId });
            triggerExplosion(p.group.position.x, p.group.position.y, p.group.position.z, p.weaponType);
            triggerBanner(`👑 BOUNTY SEIZED! +50 COIN JACKPOT!`);
            break;
          }
        }
      }
    }

    if (hit) {
      p.active = false;
      p.group.visible = false;
    }
  }
}

// --- Sync Remote Players ---
function updateRemotePlayers() {
  const currentRemoteIds = new Set<string>();

  otherPlayers.value.forEach((p: any) => {
    currentRemoteIds.add(p.playerId);

    let mesh = remotePlayerMeshes.get(p.playerId);
    if (!mesh) {
      const colorNum = parseInt(p.color.replace('#', '0x'), 16) || 0xef4444;
      mesh = createRealCharacterMesh(colorNum, p.nickname);
      scene.add(mesh);
      remotePlayerMeshes.set(p.playerId, mesh);
    }

    mesh.position.lerp(new THREE.Vector3(p.x, p.y || 0, p.z), 0.25);
    mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, p.yaw, 0.25);

    const legLeft = mesh.getObjectByName('legLeft');
    const legRight = mesh.getObjectByName('legRight');
    if (legLeft && legRight) {
      if (p.isMoving) {
        const swing = Math.sin(performance.now() * 0.012) * 0.45;
        legLeft.rotation.x = swing;
        legRight.rotation.x = -swing;
      } else {
        legLeft.rotation.x = 0;
        legRight.rotation.x = 0;
      }
    }

    updatePlayerWeapon(mesh, p.equippedStaff || 'plasma_staff');
    const crown = mesh.getObjectByName('bountyCrownAnchor');
    if (crown) {
      crown.visible = !!p.isBounty;
      crown.rotation.y += 0.04;
    }
  });

  remotePlayerMeshes.forEach((mesh, id) => {
    if (!currentRemoteIds.has(id)) {
      scene.remove(mesh);
      remotePlayerMeshes.delete(id);
    }
  });
}

// --- Sync Harvestables (Crystals, Arcane Targets, Secret Wall) ---
function updateHarvestables(time: number) {
  harvestables.value.forEach((node: any) => {
    let meshGroup = harvestableMeshes.get(node.id);
    if (!meshGroup) {
      meshGroup = createHarvestableMesh(node);
      scene.add(meshGroup);
      harvestableMeshes.set(node.id, meshGroup);
    }

    meshGroup.visible = node.active;

    if (node.active) {
      if (node.type === 'crystal') {
        meshGroup.rotation.y += 0.02;
        meshGroup.position.y = node.y + Math.sin(time * 0.003 + node.x) * 0.12;
      } else if (node.type === 'gold_coin') {
        meshGroup.rotation.y += 0.04;
        meshGroup.position.y = node.y + Math.sin(time * 0.004 + node.z) * 0.08;
      } else if (node.type === 'target_drone') {
        meshGroup.rotation.y += 0.035;
        meshGroup.position.y = node.y + Math.sin(time * 0.004 + node.x) * 0.3;
      }
    }
  });
}

function createHarvestableMesh(node: any): THREE.Group {
  const group = new THREE.Group();
  group.position.set(node.x, node.y, node.z);

  if (node.type === 'crystal') {
    const mat = new THREE.MeshStandardMaterial({
      color: node.color,
      emissive: node.color,
      emissiveIntensity: 0.9,
      roughness: 0.1,
      metalness: 0.3,
    });

    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.0, 6), mat);
    c1.position.y = 1.0;
    group.add(c1);

    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 6), mat);
    c2.position.set(0.4, 0.7, 0.2);
    c2.rotation.z = -0.3;
    group.add(c2);

    const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 6), mat);
    c3.position.set(-0.35, 0.6, -0.2);
    c3.rotation.x = -0.25;
    group.add(c3);
  } else if (node.type === 'gold_coin') {
    const coinTex = createDetailedCoinTexture();
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.9,
      roughness: 0.2,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: coinTex,
      metalness: 0.85,
      roughness: 0.25,
    });
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24),
      [rimMat, faceMat, faceMat]
    );
    coin.rotation.x = Math.PI / 2;
    coin.castShadow = true;
    group.add(coin);

    // Subtle outer metallic bevel ring
    const bevel = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.025, 6, 24),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.95, roughness: 0.1 })
    );
    group.add(bevel);
  } else if (node.type === 'target_drone') {
    // Medieval Archery / Spell Practice Target Board (Round wooden board with concentric rings, NO planetary rings!)
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const board = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 16), boardMat);
    board.rotation.x = Math.PI / 2;
    board.castShadow = true;
    group.add(board);

    // Outer Target Ring
    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
    );
    outerRing.rotation.x = Math.PI / 2;
    group.add(outerRing);

    // Bullseye
    const bullseye = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.6 })
    );
    bullseye.rotation.x = Math.PI / 2;
    group.add(bullseye);
  } else if (node.type === 'secret_wall') {
    const wallGeo = new THREE.BoxGeometry(4.4, 4.0, 0.9);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x332a45,
      roughness: 0.85,
    });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    group.add(wall);

    const rune = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.2, 1.0),
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0xa855f7,
        emissiveIntensity: 2.0,
      })
    );
    rune.position.y = 0.5;
    group.add(rune);
  } else if (node.type === 'steam_vent') {
    const vent = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.6, 0.35, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 })
    );
    group.add(vent);
  }

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return group;
}

// --- Sync NPCs (Bolt, Dr. Vex, Commander Vance) ---
function updateNpcs(time: number) {
  npcs.value.forEach((npc: any) => {
    let meshGroup = npcMeshes.get(npc.id);
    if (!meshGroup) {
      meshGroup = createNpcMesh(npc);
      scene.add(meshGroup);
      npcMeshes.set(npc.id, meshGroup);
    }

    if (npc.id === 'bolt_mechanic') {
      // Idle chassis breathing bob
      meshGroup.rotation.y = 0.8 + Math.sin(time * 0.0018) * 0.06;

      // Wrench arm subtle rhythmic repair motion
      const wrenchArm = meshGroup.getObjectByName('boltWrenchArm');
      if (wrenchArm) {
        wrenchArm.rotation.x = Math.sin(time * 0.004) * 0.15;
      }

      // Eye optic glow pulse
      const eye = meshGroup.getObjectByName('boltEye') as THREE.Mesh;
      if (eye && (eye.material as THREE.MeshStandardMaterial).emissiveIntensity !== undefined) {
        (eye.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.4 + Math.sin(time * 0.006) * 0.8;
      }

      // Furnace fire flicker
      const fLight = meshGroup.getObjectByName('boltFurnaceLight') as THREE.PointLight;
      if (fLight) {
        fLight.intensity = 1.6 + Math.sin(time * 0.015) * 0.4 + (Math.random() - 0.5) * 0.2;
      }

      // Chimney subtle vibration
      const chimneys = meshGroup.getObjectByName('boltChimneys');
      if (chimneys) {
        chimneys.position.y = Math.sin(time * 0.008) * 0.015;
      }
    } else if (npc.id === 'dr_vex') {
      // Floating staff crystal rotation & bob
      const crystal = meshGroup.getObjectByName('vexStaffCrystal');
      if (crystal) {
        crystal.rotation.y += 0.035;
        crystal.rotation.z = Math.sin(time * 0.003) * 0.15;
        crystal.position.y = 2.55 + Math.sin(time * 0.004) * 0.08;
      }

      // Alembic potion light pulsating
      const aLight = meshGroup.getObjectByName('vexAlembicLight') as THREE.PointLight;
      if (aLight) {
        aLight.intensity = 1.8 + Math.sin(time * 0.005) * 0.6;
      }

      // Casting hand gentle arcane wave
      const hand = meshGroup.getObjectByName('vexCastingHand');
      if (hand) {
        hand.rotation.x = Math.sin(time * 0.003) * 0.12;
        hand.position.y = 1.25 + Math.sin(time * 0.0035) * 0.04;
      }

      // Wizard hat tip flex
      const hat = meshGroup.getObjectByName('vexHat');
      if (hat) {
        hat.rotation.z = Math.sin(time * 0.002) * 0.05;
      }
    } else if (npc.id === 'commander_vance') {
      // Knight head scanning the courtyard perimeter
      const head = meshGroup.getObjectByName('vanceHead');
      if (head) {
        head.rotation.y = Math.sin(time * 0.0012) * 0.25;
      }

      // Crest plume fluttering in night wind
      const plume = meshGroup.getObjectByName('vancePlume');
      if (plume) {
        plume.rotation.z = Math.sin(time * 0.004) * 0.12;
      }

      // Cape billowing
      const cape = meshGroup.getObjectByName('vanceCape');
      if (cape) {
        cape.rotation.x = 0.18 + Math.sin(time * 0.0035) * 0.08;
      }

      // Outpost banners fluttering
      const b1 = meshGroup.getObjectByName('vanceBanner1');
      if (b1) {
        b1.rotation.y = Math.sin(time * 0.004) * 0.18;
      }
      const b2 = meshGroup.getObjectByName('vanceBanner2');
      if (b2) {
        b2.rotation.y = Math.sin(time * 0.004 + 1.2) * 0.18;
      }
    }
  });
}

function createNpcMesh(npc: any): THREE.Group {
  let group: THREE.Group;

  if (npc.id === 'bolt_mechanic') {
    group = createBoltMechanicMesh(npc);
  } else if (npc.id === 'dr_vex') {
    group = createDrVexMesh(npc);
  } else {
    group = createCommanderVanceMesh(npc);
  }

  // Ensure all NPC sub-meshes cast and receive shadows
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return group;
}

// 1. Bolt — The Steampunk Dieselpunk Automaton Mechanic
function createBoltMechanicMesh(npc: any): THREE.Group {
  const group = new THREE.Group();
  group.position.set(npc.x, npc.y, npc.z);
  group.rotation.y = 0.8; // Angled to face towards the summoning circle

  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.3 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.8, roughness: 0.25 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.75, roughness: 0.3 });
  const rustMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });

  // 1. Dual Heavy Caterpillar Track Assembly
  [-0.65, 0.65].forEach((tx) => {
    const trackBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 1.55), darkIronMat);
    trackBox.position.set(tx, 0.21, 0);
    group.add(trackBox);

    [-0.5, 0, 0.5].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 10), brassMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(tx, 0.18, wz);
      group.add(wheel);
    });
  });

  // Central chassis plate & hydraulic shock riser
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 1.1), darkIronMat);
  chassis.position.y = 0.28;
  group.add(chassis);

  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.4, 8), darkIronMat);
  riser.position.y = 0.55;
  group.add(riser);

  // 2. Heavy Steampunk Boiler Torso
  const boilerGeo = new THREE.CylinderGeometry(0.72, 0.82, 1.25, 12);
  const boiler = new THREE.Mesh(boilerGeo, darkIronMat);
  boiler.position.y = 1.15;
  group.add(boiler);

  // Copper reinforcement rings with rivet studs
  [0.85, 1.45].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.1, 12), copperMat);
    ring.position.y = ry;
    group.add(ring);
  });

  // Glowing Iron Furnace Firebox Belly
  const furnaceBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.44, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.9 })
  );
  furnaceBox.position.set(0, 1.0, 0.62);
  group.add(furnaceBox);

  const furnaceGrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.34, 0.15),
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 2.8,
    })
  );
  furnaceGrate.position.set(0, 1.0, 0.68);
  group.add(furnaceGrate);

  // Furnace inner flicker light
  const furnaceLight = new THREE.PointLight(0xf97316, 1.8, 6.0);
  furnaceLight.name = 'boltFurnaceLight';
  furnaceLight.position.set(0, 1.0, 0.9);
  group.add(furnaceLight);

  // Pressure Gauge on Side
  const gaugeTex = createGaugeTexture();
  const gaugeGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12);
  const gaugeMat = new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.3 });
  const gauge = new THREE.Mesh(gaugeGeo, gaugeMat);
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(-0.68, 1.35, 0.3);
  group.add(gauge);

  // Pressure valve wheel on opposite side
  const valve = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12), copperMat);
  valve.position.set(0.72, 1.35, 0.2);
  valve.rotation.y = Math.PI / 2;
  group.add(valve);

  // Dual Exhaust Chimneys on Back
  const chimneyGroup = new THREE.Group();
  chimneyGroup.name = 'boltChimneys';
  [-0.32, 0.32].forEach((cx) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 8), copperMat);
    pipe.position.set(cx, 1.95, -0.42);
    pipe.rotation.x = -0.3;
    chimneyGroup.add(pipe);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.1, 8), brassMat);
    rim.position.set(cx, 2.35, -0.55);
    rim.rotation.x = -0.3;
    chimneyGroup.add(rim);
  });
  group.add(chimneyGroup);

  // 3. Clockwork Head & Articulated Optic
  const headGroup = new THREE.Group();
  headGroup.name = 'boltHead';
  headGroup.position.set(0, 2.05, 0);

  const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.64), darkIronMat);
  headGroup.add(headBlock);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.12, 0.25), rustMat);
  brow.position.set(0, 0.24, 0.28);
  headGroup.add(brow);

  // Main Cyclopean Telescopic Lens
  const lensHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.26, 12), brassMat);
  lensHousing.rotation.x = Math.PI / 2;
  lensHousing.position.set(0, 0.02, 0.4);
  headGroup.add(lensHousing);

  const eyeLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 3.0,
      roughness: 0.1,
    })
  );
  eyeLens.name = 'boltEye';
  eyeLens.position.set(0, 0.02, 0.48);
  headGroup.add(eyeLens);

  // Secondary Targeting Diode
  const targetDiode = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 2.0 })
  );
  targetDiode.position.set(0.22, 0.14, 0.35);
  headGroup.add(targetDiode);

  const jawGrill = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.12), rustMat);
  jawGrill.position.set(0, -0.22, 0.32);
  headGroup.add(jawGrill);

  // Top Radio Antenna coil
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.55), brassMat);
  antenna.position.set(0.24, 0.52, 0);
  headGroup.add(antenna);

  const antennaTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 2.0 })
  );
  antennaTip.position.set(0.24, 0.8, 0);
  headGroup.add(antennaTip);

  group.add(headGroup);

  // 4. Heavy Jointed Mechanic Arms & Giant Wrench
  const armL = new THREE.Group();
  armL.position.set(-0.78, 1.4, 0);
  const pShoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), brassMat);
  armL.add(pShoulderL);
  const pLimbL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.65), darkIronMat);
  pLimbL.position.set(-0.15, -0.35, 0.1);
  pLimbL.rotation.z = 0.4;
  armL.add(pLimbL);
  [-0.1, 0.1].forEach((fy) => {
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), copperMat);
    finger.position.set(-0.25, -0.65 + fy, 0.2);
    finger.rotation.z = -0.4;
    armL.add(finger);
  });
  group.add(armL);

  // Right arm holding giant industrial monkey wrench
  const armR = new THREE.Group();
  armR.name = 'boltWrenchArm';
  armR.position.set(0.78, 1.4, 0);
  const pShoulderR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), brassMat);
  armR.add(pShoulderR);

  const wrenchGroup = new THREE.Group();
  wrenchGroup.name = 'boltWrench';
  wrenchGroup.position.set(0.22, -0.2, 0.35);
  wrenchGroup.rotation.x = 0.5;
  wrenchGroup.rotation.z = -0.3;

  const wrenchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.35, 8), rustMat);
  wrenchGroup.add(wrenchHandle);

  const wrenchHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.16), darkIronMat);
  wrenchHead.position.set(0, 0.65, 0);
  wrenchGroup.add(wrenchHead);

  const wrenchJaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.12), darkIronMat);
  wrenchJaw.position.set(0.16, 0.72, 0);
  wrenchGroup.add(wrenchJaw);

  const wrenchKnurl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 8), copperMat);
  wrenchKnurl.position.set(0, 0.42, 0);
  wrenchGroup.add(wrenchKnurl);

  armR.add(wrenchGroup);
  group.add(armR);

  // 5. Tool Holster on Side
  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.35, 0.4), rustMat);
  holster.position.set(-0.74, 0.85, -0.15);
  group.add(holster);

  const oilCan = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 8), copperMat);
  oilCan.position.set(-0.76, 1.05, -0.15);
  group.add(oilCan);

  return group;
}

// 2. Dr. Vex — The Eccentric Nightshade Sorcerer & Alchemist
function createDrVexMesh(npc: any): THREE.Group {
  const group = new THREE.Group();
  group.position.set(npc.x, npc.y, npc.z);
  group.rotation.y = -0.8; // Angled to face the courtyard center

  const robeMat = new THREE.MeshStandardMaterial({ color: 0x4a0e4e, roughness: 0.6 });
  const mantleMat = new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.5 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    roughness: 0.1,
    metalness: 0.2,
    transparent: true,
    opacity: 0.75,
  });

  // 1. Layered Sorcerer Robe
  const robeGeo = new THREE.CylinderGeometry(0.42, 0.88, 1.45, 12);
  const robe = new THREE.Mesh(robeGeo, robeMat);
  robe.position.y = 0.72;
  group.add(robe);

  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.89, 0.12, 12), goldTrimMat);
  hem.position.y = 0.08;
  group.add(hem);

  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.38, 10), mantleMat);
  mantle.position.y = 1.35;
  group.add(mantle);

  const amulet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 8), goldTrimMat);
  amulet.position.set(0, 1.25, 0.44);
  amulet.rotation.x = Math.PI / 2;
  group.add(amulet);

  const gem = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 2.5 })
  );
  gem.position.set(0, 1.25, 0.48);
  group.add(gem);

  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.12, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
  );
  belt.position.y = 0.95;
  group.add(belt);

  // 3 Mini potion vials on belt
  const vialColors = [0xef4444, 0x06b6d4, 0xa855f7];
  vialColors.forEach((vc, idx) => {
    const vx = -0.22 + idx * 0.22;
    const vial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: vc, emissive: vc, emissiveIntensity: 1.5, roughness: 0.1 })
    );
    vial.position.set(vx, 0.92, 0.32);
    group.add(vial);
  });

  // 2. Head, Glowing Cyan Eyes & Wizard Beard
  const headCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.58, 8), mantleMat);
  headCowl.position.y = 1.85;
  group.add(headCowl);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 3.5 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
  eyeL.position.set(-0.11, 1.88, 0.32);
  group.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
  eyeR.position.set(0.11, 1.88, 0.32);
  group.add(eyeR);

  const beard = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.85, 6),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 })
  );
  beard.position.set(0, 1.4, 0.28);
  beard.rotation.x = 0.15;
  group.add(beard);

  // Tall Crooked Wizard Hat
  const hatGroup = new THREE.Group();
  hatGroup.name = 'vexHat';
  hatGroup.position.set(0, 2.12, 0);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.06, 16), mantleMat);
  brim.rotation.x = -0.1;
  hatGroup.add(brim);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 12), goldTrimMat);
  hatBand.position.y = 0.1;
  hatGroup.add(hatBand);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.1, 8), mantleMat);
  hatCone.position.set(0, 0.65, -0.15);
  hatCone.rotation.x = -0.3;
  hatGroup.add(hatCone);

  group.add(hatGroup);

  // 3. Hands & Catalyst Staff
  const handL = new THREE.Group();
  handL.name = 'vexCastingHand';
  handL.position.set(-0.5, 1.25, 0.35);

  const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.6, 8), mantleMat);
  sleeveL.rotation.x = 0.6;
  handL.add(sleeveL);

  const palmL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshStandardMaterial({ color: 0xfde047 }));
  palmL.position.set(0, -0.25, 0.25);
  handL.add(palmL);
  group.add(handL);

  // Catalyst Staff
  const staff = new THREE.Group();
  staff.position.set(0.65, 0, 0.35);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 8), woodMat);
  shaft.position.y = 1.15;
  staff.add(shaft);

  for (let p = 0; p < 4; p++) {
    const angle = (p / 4) * Math.PI * 2;
    const prong = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.35, 4), goldTrimMat);
    prong.position.set(Math.cos(angle) * 0.12, 2.35, Math.sin(angle) * 0.12);
    prong.rotation.z = Math.cos(angle) * 0.2;
    prong.rotation.x = Math.sin(angle) * 0.2;
    staff.add(prong);
  }

  const floatingCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24),
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 2.4,
      roughness: 0.1,
    })
  );
  floatingCrystal.name = 'vexStaffCrystal';
  floatingCrystal.position.set(0, 2.55, 0);
  staff.add(floatingCrystal);

  const staffLight = new THREE.PointLight(0xa855f7, 1.8, 6);
  staffLight.position.set(0, 2.55, 0);
  staff.add(staffLight);

  group.add(staff);

  // 4. Intricate Alchemy Workstation Desk
  const labDesk = new THREE.Group();
  labDesk.position.set(0, 0, 1.15);

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.15, 1.35), woodMat);
  deskTop.position.y = 0.82;
  labDesk.add(deskTop);

  [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.55], [1.15, 0.55]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.82, 0.16), woodMat);
    leg.position.set(lx, 0.41, lz);
    labDesk.add(leg);
  });

  // Bubbling Emerald Glass Alembic Flask
  const alembicFlask = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), glassMat);
  alembicFlask.position.set(-0.55, 1.18, 0);
  labDesk.add(alembicFlask);

  const potionLiquid = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 2.2,
      roughness: 0.1,
    })
  );
  potionLiquid.position.set(-0.55, 1.16, 0);
  labDesk.add(potionLiquid);

  const alembicLight = new THREE.PointLight(0x10b981, 2.0, 6.0);
  alembicLight.name = 'vexAlembicLight';
  alembicLight.position.set(-0.55, 1.25, 0);
  labDesk.add(alembicLight);

  // Glass Condenser Tubing to Secondary Flask
  const tube = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 12), glassMat);
  tube.position.set(-0.25, 1.35, 0);
  tube.rotation.y = Math.PI / 2;
  labDesk.add(tube);

  const receiverFlask = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, 0.35, 8),
    new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 1.5, roughness: 0.2 })
  );
  receiverFlask.position.set(0.05, 1.05, 0);
  labDesk.add(receiverFlask);

  // Open Ancient Spell Grimoire
  const grimoireTex = createGrimoirePageTexture();
  const bookstand = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.2, 0.5), woodMat);
  bookstand.position.set(0.65, 0.95, -0.05);
  bookstand.rotation.x = -0.25;
  labDesk.add(bookstand);

  const bookMat = new THREE.MeshStandardMaterial({ map: grimoireTex, roughness: 0.7 });
  const bookPages = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.44), bookMat);
  bookPages.position.set(0.65, 1.05, -0.05);
  bookPages.rotation.x = -0.25;
  labDesk.add(bookPages);

  const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.15, 8), woodMat);
  mortar.position.set(-0.95, 0.95, 0.25);
  labDesk.add(mortar);

  const scroll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.38, 8),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
  );
  scroll.rotation.z = Math.PI / 2;
  scroll.position.set(0.2, 0.92, 0.35);
  labDesk.add(scroll);

  group.add(labDesk);

  return group;
}

// 3. Commander Vance — The Stalwart Vanguard Knight & Reliquary Master
function createCommanderVanceMesh(npc: any): THREE.Group {
  const group = new THREE.Group();
  group.position.set(npc.x, npc.y, npc.z);
  group.rotation.y = 0; // Standing facing south toward player spawn

  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.88, roughness: 0.25 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });
  const royalBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });

  // 1. Armored Legs & Steel Sabatons
  [-0.26, 0.26].forEach((lx) => {
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.7, 8), steelMat);
    greave.position.set(lx, 0.35, 0);
    group.add(greave);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), goldTrimMat);
    knee.position.set(lx, 0.72, 0.1);
    group.add(knee);

    const sabaton = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.36), darkSteelMat);
    sabaton.position.set(lx, 0.08, 0.08);
    group.add(sabaton);
  });

  // 2. Royal Blue Tunic Skirt & Belt
  const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.68, 0.65, 10), royalBlueMat);
  tunicSkirt.position.y = 0.78;
  group.add(tunicSkirt);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.56), darkSteelMat);
  belt.position.y = 1.05;
  group.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.58), goldTrimMat);
  buckle.position.y = 1.05;
  group.add(buckle);

  // 3. Polished Steel Cuirass with Golden Heraldic Crest
  const cuirass = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.92, 0.52), steelMat);
  cuirass.position.y = 1.45;
  group.add(cuirass);

  const chestEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.06), goldTrimMat);
  chestEmblem.position.set(0, 1.55, 0.28);
  group.add(chestEmblem);

  [-0.64, 0.64].forEach((px) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), steelMat);
    pauldron.position.set(px, 1.82, 0);
    pauldron.scale.set(1.1, 0.8, 1.1);
    group.add(pauldron);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 6, 12), goldTrimMat);
    rim.position.set(px, 1.82, 0);
    rim.rotation.x = Math.PI / 2;
    group.add(rim);
  });

  // 4. Knight Greathelm & Regal Crest Plume
  const headGroup = new THREE.Group();
  headGroup.name = 'vanceHead';
  headGroup.position.set(0, 2.18, 0);

  const greathelm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.72, 10), darkSteelMat);
  headGroup.add(greathelm);

  const visorH = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.08, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 2.5 })
  );
  visorH.position.set(0, 0.05, 0.24);
  headGroup.add(visorH);

  const visorV = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.24, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 2.5 })
  );
  visorV.position.set(0, -0.05, 0.24);
  headGroup.add(visorV);

  const plumeGroup = new THREE.Group();
  plumeGroup.name = 'vancePlume';
  plumeGroup.position.set(0, 0.38, 0);

  const plumeHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.15, 8), goldTrimMat);
  plumeGroup.add(plumeHolder);

  const plumeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.75), crimsonMat);
  plumeMesh.position.set(0, 0.2, -0.25);
  plumeMesh.rotation.x = -0.3;
  plumeGroup.add(plumeMesh);

  headGroup.add(plumeGroup);
  group.add(headGroup);

  // 5. Billowing Royal Blue Knight Cloak
  const cape = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, side: THREE.DoubleSide })
  );
  cape.name = 'vanceCape';
  cape.position.set(0, 1.35, -0.32);
  cape.rotation.x = 0.18;
  group.add(cape);

  [-0.32, 0.32].forEach((bx) => {
    const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), goldTrimMat);
    brooch.position.set(bx, 1.82, -0.28);
    group.add(brooch);
  });

  // 6. Knight Greatsword Planted in Stone
  const sword = new THREE.Group();
  sword.position.set(0, 0, 0.42);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 0.04), steelMat);
  blade.position.y = 0.8;
  sword.add(blade);

  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.12), goldTrimMat);
  crossguard.position.y = 1.6;
  sword.add(crossguard);

  const swordHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8), darkSteelMat);
  swordHilt.position.y = 1.8;
  sword.add(swordHilt);

  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), goldTrimMat);
  pommel.position.y = 2.0;
  sword.add(pommel);

  group.add(sword);

  const gauntletL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), steelMat);
  gauntletL.position.set(-0.16, 1.95, 0.42);
  group.add(gauntletL);

  const gauntletR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), steelMat);
  gauntletR.position.set(0.16, 1.95, 0.42);
  group.add(gauntletR);

  // 7. Massive Medieval Kite Shield Planted in Ground
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.95, 0.85, 0.35);
  shieldGroup.rotation.y = 0.3;
  shieldGroup.rotation.z = -0.08;

  const shieldTex = createShieldEmblemTexture();
  const shieldMat = new THREE.MeshStandardMaterial({ map: shieldTex, roughness: 0.4, metalness: 0.3 });

  const shieldMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.65, 0.12), shieldMat);
  shieldGroup.add(shieldMesh);

  const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.72, 0.08), goldTrimMat);
  shieldRim.position.z = -0.04;
  shieldGroup.add(shieldRim);

  group.add(shieldGroup);

  // 8. Outpost Sentinel Banners & Lantern behind Vance
  [[-1.8, -0.6], [1.8, -0.6]].forEach(([fx, fz], idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.6, 8), darkSteelMat);
    pole.position.set(fx, 2.3, fz);
    group.add(pole);

    const spearhead = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 6), goldTrimMat);
    spearhead.position.set(fx, 4.75, fz);
    group.add(spearhead);

    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5, side: THREE.DoubleSide })
    );
    banner.name = `vanceBanner${idx + 1}`;
    banner.position.set(fx + 0.42, 3.7, fz);
    group.add(banner);
  });

  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), darkSteelMat);
  lanternPost.position.set(1.5, 1.1, 0.8);
  group.add(lanternPost);

  const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.08), darkSteelMat);
  lanternArm.position.set(1.35, 2.15, 0.8);
  group.add(lanternArm);

  const lanternLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.12, 0.35, 6),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 2.2 })
  );
  lanternLamp.position.set(1.2, 1.95, 0.8);
  group.add(lanternLamp);

  const lanternLight = new THREE.PointLight(0xf59e0b, 1.8, 8.0);
  lanternLight.position.set(1.2, 1.95, 0.8);
  group.add(lanternLight);

  return group;
}

// --- Proximity Detection for Interactions ---
function checkProximities() {
  const px = playerState.x;
  const pz = playerState.z;
  let target: InteractionTarget | null = null;

  for (const npc of npcs.value) {
    const dx = px - npc.x;
    const dz = pz - npc.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 3.2) {
      target = {
        type: 'npc',
        id: npc.id,
        prompt: `Converse with ${npc.name}`,
        data: npc,
      };
      break;
    }
  }

  if (!target) {
    for (const h of harvestables.value) {
      if (!h.active || h.type === 'steam_vent' || h.type === 'target_drone' || h.type === 'secret_wall') continue;
      const dx = px - h.x;
      const dz = pz - h.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      const autoDist = myPlayer.value?.hasMagnet ? 6.5 : 2.5;
      if (h.type === 'gold_coin' && dist < autoDist) {
        sendGameAction({ type: 'harvest_resource', resourceId: h.id });
        break;
      }

      if (h.type === 'crystal' && dist < 3.8) {
        target = {
          type: 'crystal',
          id: h.id,
          prompt: `Harvest Crystal (+${h.coinsReward} Coins)`,
          data: h,
        };
        break;
      }
    }
  }

  nearbyTarget.value = target;
}

// --- Interaction Handler ---
function triggerInteraction() {
  if (!nearbyTarget.value) return;

  const target = nearbyTarget.value;

  if (target.type === 'npc') {
    activeDialogueNpc.value = target.data;
    dialoguePage.value = 0;
  } else if (target.type === 'crystal') {
    sendGameAction({ type: 'harvest_resource', resourceId: target.id });
  }
}

function handleCanvasPointerDown(e: PointerEvent) {
  // Only trigger on primary left click
  if (e.button !== 0) return;
  // If modals are open, do not shoot
  if (activeDialogueNpc.value || isShopOpen.value || showHelp.value) return;

  if (document.pointerLockElement !== canvasContainer.value) {
    requestPointerLock();
  } else {
    triggerStaffBlast();
  }
}

// --- Dialogue Handlers ---
function closeDialogue() {
  activeDialogueNpc.value = null;
  dialoguePage.value = 0;
}

function canAcceptQuestFromNpc(npc: any): boolean {
  if (!npc.quest) return false;
  return !activeQuest.value || activeQuest.value.id !== npc.quest.id;
}

function canClaimQuestFromNpc(npc: any): boolean {
  if (!npc.quest || !activeQuest.value) return false;
  return activeQuest.value.id === npc.quest.id && activeQuest.value.completed;
}

function acceptQuest(npc: any) {
  sendGameAction({ type: 'accept_quest', npcId: npc.id });
  closeDialogue();
}

function claimQuest(npc: any) {
  sendGameAction({ type: 'claim_quest', npcId: npc.id });
  closeDialogue();
}

function openShopFromNpc() {
  closeDialogue();
  isShopOpen.value = true;
  shopTab.value = 'shop';
}

function toggleShop() {
  isShopOpen.value = !isShopOpen.value;
  if (isShopOpen.value) shopTab.value = 'shop';
}

function canAfford(item: any): boolean {
  if (item.currency === 'coins') return myCoins.value >= item.cost;
  return myGems.value >= item.cost;
}

function buyItem(item: any) {
  sendGameAction({ type: 'buy_item', itemId: item.id });
}

function equipItem(itemId: string) {
  sendGameAction({ type: 'equip_item', itemId });
}

// --- Keyboard Input Listeners ---
function handleKeyDown(e: KeyboardEvent) {
  if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    keys.Shift = true;
  }

  // Spacebar Jumping (Prevent page scrolling & trigger jump immediately)
  if (e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar') {
    e.preventDefault();
    if (!e.repeat) {
      keys.Space = true;
      triggerJump();
    }
    return;
  }

  // Arrow Keys (Prevent page scrolling and allow camera looking)
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
  }

  if (e.repeat) return;

  if (e.key in keys) {
    keys[e.key as keyof typeof keys] = true;
  }
  if (e.key === '1') {
    switchWeapon('plasma_staff');
  } else if (e.key === '2') {
    switchWeapon('mystic_longbow');
  } else if (e.key === '3') {
    switchWeapon('void_orb');
  }
  if (e.key.toLowerCase() === 'v') {
    toggleCameraMode();
  }
  if (e.key.toLowerCase() === 'y') {
    toggleInvertY();
  }
  if (e.key.toLowerCase() === 'e') {
    triggerInteraction();
  }
  if (e.key.toLowerCase() === 'f') {
    triggerStaffBlast();
  }
  if (e.key.toLowerCase() === 'b') {
    toggleShop();
  }
  if (e.key === 'Escape') {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    closeDialogue();
    isShopOpen.value = false;
    showHelp.value = false;
  }
}

function handleKeyUp(e: KeyboardEvent) {
  if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    keys.Shift = false;
  }
  if (e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar') {
    keys.Space = false;
    return;
  }
  if (e.key in keys) {
    keys[e.key as keyof typeof keys] = false;
  }
}

function handleResize() {
  if (!canvasContainer.value || !renderer || !camera) return;
  const w = canvasContainer.value.clientWidth;
  const h = canvasContainer.value.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
</script>

<style scoped>
.quest-world-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  background: #0c1322;
}

.viewport-canvas {
  width: 100%;
  height: 100%;
}

/* Glassmorphism UI */
.glass-panel {
  background: rgba(15, 23, 42, 0.88);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(56, 189, 248, 0.3);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6), inset 0 0 16px rgba(56, 189, 248, 0.1);
  border-radius: 12px;
}

/* HUD Top */
.hud-top {
  position: absolute;
  top: 16px;
  left: 20px;
  right: 20px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  pointer-events: none;
  z-index: 10;
}

.hud-left,
.hud-center,
.hud-right {
  display: flex;
  align-items: center;
  gap: 12px;
  pointer-events: auto;
}

.hud-left {
  flex-direction: column;
  align-items: flex-start;
}

.hud-center {
  flex-direction: column;
  align-items: center;
}

/* Wallet */
.wallet-badge {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 18px;
  color: #f1f5f9;
}

.wallet-stat {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: 1.15rem;
  letter-spacing: 0.5px;
  position: relative;
}

.wallet-divider {
  width: 1px;
  height: 20px;
  background: rgba(255, 255, 255, 0.15);
}

.delta-badge {
  position: absolute;
  top: -14px;
  right: -14px;
  font-size: 0.75rem;
  padding: 2px 6px;
  border-radius: 10px;
  font-weight: 800;
}

.delta-badge.pos {
  background: #f59e0b;
  color: #000;
}

.delta-badge.gem-pos {
  background: #38bdf8;
  color: #000;
}

/* Quest Tracker */
.quest-tracker {
  padding: 10px 14px;
  width: 230px;
  color: white;
}

.quest-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 800;
  margin-bottom: 6px;
  letter-spacing: 0.5px;
}

.quest-progress-bar {
  width: 100%;
  height: 6px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 4px;
}

.quest-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #38bdf8, #a855f7);
}

.quest-status-text {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #cbd5e1;
}

.quest-ready-badge {
  color: #4ade80;
  font-weight: 800;
}

/* Bounty Hunter Mode Banner */
.bounty-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  font-size: 0.82rem;
  font-weight: 800;
  color: white;
  letter-spacing: 0.5px;
  border-color: rgba(250, 204, 21, 0.4);
}

.bounty-banner.is-me-bounty {
  background: rgba(180, 83, 9, 0.9);
  border-color: #facc15;
  box-shadow: 0 0 20px rgba(250, 204, 21, 0.5);
}

.bounty-crown {
  font-size: 1.2rem;
}

.bounty-status-active {
  color: #fef08a;
}

.bounty-status-hunt {
  color: #f43f5e;
}

.bounty-status-ready {
  color: #38bdf8;
}

/* Room Pill */
.room-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  color: white;
  font-size: 0.85rem;
  letter-spacing: 0.5px;
}

.room-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #38bdf8;
}

.room-dot.pulse {
  box-shadow: 0 0 10px #38bdf8;
}

.staff-badge {
  color: #38bdf8;
  font-weight: 700;
}

.room-sep {
  opacity: 0.3;
}

/* Buttons */
.hud-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 15px;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  cursor: pointer;
  font-weight: 800;
  letter-spacing: 0.5px;
  transition: all 0.2s;
}

.hud-btn:hover {
  background: rgba(56, 189, 248, 0.35);
  transform: translateY(-2px);
}

.hud-btn.btn-active-glow {
  background: rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.9);
  box-shadow: 0 0 12px rgba(168, 85, 247, 0.6);
}

/* Crosshair */
.aim-crosshair {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 5;
}

.crosshair-rune {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1.5px solid rgba(56, 189, 248, 0.8);
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.8);
}

/* Floating Banner */
.floating-banner {
  position: absolute;
  top: 92px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 24px;
  color: #facc15;
  font-weight: 900;
  font-size: 1.15rem;
  letter-spacing: 1px;
  z-index: 15;
  border-color: #facc15;
  box-shadow: 0 0 24px rgba(250, 204, 21, 0.6);
}

/* Interaction Prompt */
.interaction-prompt {
  position: absolute;
  bottom: 84px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 22px;
  color: white;
  font-weight: 800;
  cursor: pointer;
  z-index: 10;
  border-color: #38bdf8;
  box-shadow: 0 0 20px rgba(56, 189, 248, 0.4);
}

.key-pill {
  background: #38bdf8;
  color: #000;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 900;
}

/* Event Ticker */
.event-ticker {
  position: absolute;
  bottom: 24px;
  left: 20px;
  display: flex;
  flex-direction: column-reverse;
  gap: 6px;
  pointer-events: none;
  z-index: 10;
}

.event-pill {
  padding: 6px 12px;
  font-size: 0.8rem;
  color: #e2e8f0;
}

/* Touch Action Bar */
.touch-controls-bar {
  position: absolute;
  bottom: 24px;
  right: 20px;
  display: flex;
  gap: 10px;
  z-index: 10;
}

.touch-action-btn {
  padding: 12px 18px;
  border-radius: 12px;
  border: none;
  color: white;
  font-weight: 800;
  font-size: 0.95rem;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.6);
  transition: transform 0.1s;
}

.touch-action-btn:active {
  transform: scale(0.95);
}

.shoot-btn {
  background: linear-gradient(135deg, #0284c7, #38bdf8);
}

.jump-btn {
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
}

.interact-btn {
  background: linear-gradient(135deg, #10b981, #059669);
}

/* Modals */
.modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.dialogue-card,
.help-card {
  width: 90%;
  max-width: 520px;
  padding: 24px;
  color: white;
}

.dialogue-header,
.help-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.npc-avatar {
  font-size: 2.2rem;
  background: rgba(255, 255, 255, 0.1);
  padding: 8px;
  border-radius: 12px;
}

.npc-name {
  margin: 0;
  font-size: 1.3rem;
  letter-spacing: 0.5px;
}

.npc-title {
  font-size: 0.8rem;
  color: #94a3b8;
}

.close-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 1.4rem;
  cursor: pointer;
}

.dialogue-body {
  font-size: 1.05rem;
  line-height: 1.5;
  margin-bottom: 20px;
}

.quest-offer-box {
  margin-top: 16px;
  padding: 12px;
  background: rgba(56, 189, 248, 0.15);
  border: 1px solid rgba(56, 189, 248, 0.35);
  border-radius: 8px;
}

.offer-header {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 6px;
}

.offer-badge {
  background: #0284c7;
  color: white;
  padding: 2px 6px;
  font-size: 0.7rem;
  border-radius: 4px;
  font-weight: 800;
}

.offer-title {
  font-weight: 800;
}

.offer-desc {
  font-size: 0.85rem;
  color: #cbd5e1;
  margin: 4px 0 8px 0;
}

.offer-rewards {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
}

.reward-tag {
  background: rgba(255, 255, 255, 0.1);
  padding: 2px 8px;
  border-radius: 6px;
  font-weight: 700;
}

.dialogue-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.dialogue-btn {
  padding: 10px 16px;
  border-radius: 8px;
  border: none;
  font-weight: 800;
  cursor: pointer;
  letter-spacing: 0.5px;
}

.dialogue-btn.primary {
  background: #0284c7;
  color: white;
}

.dialogue-btn.warning {
  background: #f59e0b;
  color: #000;
}

.dialogue-btn.success {
  background: #10b981;
  color: white;
}

.dialogue-btn.secondary {
  background: rgba(255, 255, 255, 0.15);
  color: white;
}

.dialogue-btn.full-width {
  width: 100%;
  margin-top: 16px;
}

/* Shop Modal */
.shop-card {
  width: 90%;
  max-width: 680px;
  max-height: 85vh;
  padding: 24px;
  display: flex;
  flex-direction: column;
  color: white;
}

.shop-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.shop-tabs {
  display: flex;
  gap: 8px;
}

.tab-btn {
  padding: 8px 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  color: #cbd5e1;
  font-weight: 800;
  cursor: pointer;
}

.tab-btn.active {
  background: #0284c7;
  border-color: #38bdf8;
  color: white;
}

.shop-wallet {
  display: flex;
  align-items: center;
  gap: 10px;
}

.wallet-badge-sm {
  background: rgba(255, 255, 255, 0.1);
  padding: 4px 10px;
  border-radius: 8px;
  font-weight: 800;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
  overflow-y: auto;
  padding-right: 6px;
}

.item-card {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}

.item-card.owned {
  border-color: rgba(56, 189, 248, 0.3);
}

.item-icon-wrap {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.item-icon {
  font-size: 2rem;
}

.owned-ribbon {
  font-size: 0.65rem;
  background: #0ea5e9;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 800;
}

.item-title {
  font-weight: 800;
  font-size: 1rem;
}

.item-desc {
  font-size: 0.8rem;
  color: #94a3b8;
  margin-top: 4px;
}

.category-tag-sm {
  display: inline-block;
  font-size: 0.65rem;
  background: rgba(255, 255, 255, 0.1);
  padding: 1px 6px;
  border-radius: 4px;
  margin-top: 6px;
  color: #38bdf8;
  font-weight: 800;
}

.item-action-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 6px;
}

.item-cost {
  font-weight: 800;
  font-size: 1rem;
}

.buy-btn,
.equip-btn {
  padding: 6px 14px;
  border-radius: 6px;
  border: none;
  font-weight: 800;
  cursor: pointer;
}

.buy-btn {
  background: #0284c7;
  color: white;
}

.buy-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.equip-btn {
  background: rgba(255, 255, 255, 0.15);
  color: white;
}

.equip-btn.equipped {
  background: #10b981;
  color: white;
}

.active-badge {
  font-size: 0.75rem;
  color: #38bdf8;
  font-weight: 800;
}

/* Help Grid */
.help-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.help-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.05);
  padding: 8px 12px;
  border-radius: 8px;
}

.help-key {
  font-weight: 800;
  color: #38bdf8;
}

.help-desc {
  font-size: 0.85rem;
  color: #cbd5e1;
  text-align: right;
  max-width: 65%;
}

/* 3 Switchable Ranged Weapons Quickbar */
.weapons-quickbar {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  padding: 6px 10px;
  z-index: 12;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.88);
  border: 1px solid rgba(56, 189, 248, 0.35);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6), inset 0 0 16px rgba(56, 189, 248, 0.1);
}

.weapon-slot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  user-select: none;
}

.weapon-slot:hover {
  background: rgba(56, 189, 248, 0.12);
  border-color: rgba(56, 189, 248, 0.4);
  color: #f1f5f9;
  transform: translateY(-2px);
}

.weapon-slot.active {
  background: linear-gradient(135deg, rgba(2, 132, 199, 0.35), rgba(56, 189, 248, 0.2));
  border-color: #38bdf8;
  color: #f8fafc;
  box-shadow: 0 0 18px rgba(56, 189, 248, 0.45), inset 0 0 12px rgba(56, 189, 248, 0.2);
}

.weapon-slot-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 900;
  color: #38bdf8;
}

.weapon-slot.active .weapon-slot-key {
  background: #38bdf8;
  color: #0c1322;
  border-color: #38bdf8;
}

.weapon-slot-icon {
  font-size: 1.25rem;
  line-height: 1;
}

.weapon-slot-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
}

.weapon-slot-name {
  font-size: 0.85rem;
  font-weight: 800;
  letter-spacing: 0.3px;
  color: #f1f5f9;
}

.weapon-slot-type {
  font-size: 0.7rem;
  font-weight: 600;
  color: #94a3b8;
}

.weapon-slot.active .weapon-slot-type {
  color: #7dd3fc;
}

@media (max-width: 768px) {
  .weapons-quickbar {
    bottom: 86px;
    padding: 4px 6px;
    gap: 6px;
  }
  .weapon-slot {
    padding: 6px 8px;
    gap: 6px;
  }
  .weapon-slot-meta {
    display: none;
  }
}

/* Pointer Lock Aim Prompt Banner */
.pointer-lock-prompt {
  position: absolute;
  top: 76px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 18px;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(56, 189, 248, 0.5);
  border-radius: 20px;
  color: #38bdf8;
  font-weight: 800;
  font-size: 0.9rem;
  letter-spacing: 0.4px;
  cursor: pointer;
  z-index: 25;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.6), 0 0 16px rgba(56, 189, 248, 0.25);
  transition: all 0.2s ease;
  user-select: none;
}

.pointer-lock-prompt:hover {
  background: rgba(2, 132, 199, 0.35);
  border-color: #38bdf8;
  transform: translateX(-50%) scale(1.04);
}

.pointer-lock-prompt .lock-icon {
  font-size: 1.1rem;
}
</style>
