// Danh sách lá bài (theo mẫu yêu cầu)
const CARDS = [
    {
        cost: { food: 1, gold: 0, magic: 1 },
        types: ["beast", "scout"],
        vp: 2,
        name: "Forest Lynx",
        victoryCondition: "",
        costDiscounts: "Nếu đã có 1 lá 'scout' trên sân, giảm 1 food",
        effect: ["Di chuyển thêm 1 ô", "Nhận 1 vàng"],
        effectNeed: ["Kích hoạt khi vừa triệu hồi", "Chỉ khi có 2 lá 'beast'"]
    },
    {
        cost: { food: 0, gold: 2, magic: 0 },
        types: ["merchant", "human"],
        vp: 3,
        name: "Gold Peddler",
        victoryCondition: "Chỉ nhận VP nếu có ít nhất 2 lá 'merchant' trên sân",
        costDiscounts: "Nếu bạn có <2 vàng, giảm 1 vàng",
        effect: ["Nhận 2 vàng"],
        effectNeed: [""]
    },
    {
        cost: { food: 2, gold: 1, magic: 0 },
        types: ["warrior", "beast"],
        vp: 4,
        name: "Wolf Rider",
        victoryCondition: "",
        costDiscounts: "",
        effect: ["Gây 2 sát thương cho 1 sinh vật đối phương"],
        effectNeed: ["Chỉ kích hoạt khi có 1 lá 'warrior'"]
    },
    {
        cost: { food: 0, gold: 0, magic: 3 },
        types: ["mage", "spirit"],
        vp: 1,
        name: "Spirit Channeler",
        victoryCondition: "Chỉ nhận VP nếu có 1 lá 'spirit' trên sân",
        costDiscounts: "Nếu có 1 lá 'mage', giảm 1 magic",
        effect: ["Sao chép hiệu ứng của 1 lá khác"],
        effectNeed: [""]
    },
    {
        cost: { food: 2, gold: 0, magic: 0 },
        types: ["beast", "giant"],
        vp: 5,
        name: "Hill Giant",
        victoryCondition: "",
        costDiscounts: "",
        effect: ["Tăng 1 VP cho mỗi lá 'beast' trên sân bạn"],
        effectNeed: [""]
    },
    {
        cost: { food: 1, gold: 2, magic: 0 },
        types: ["beast", "merchant"],
        vp: 2,
        name: "Traveling Bear",
        victoryCondition: "Chỉ nhận VP nếu có 1 lá 'merchant' trên sân",
        costDiscounts: "Nếu có 2 lá 'beast', giảm 1 food",
        effect: ["Nhận 1 food"],
        effectNeed: [""]
    },
    {
        cost: { food: 0, gold: 1, magic: 2 },
        types: ["spirit", "mage"],
        vp: 3,
        name: "Arcane Owl",
        victoryCondition: "",
        costDiscounts: "Nếu có 1 lá 'spirit', giảm 1 magic",
        effect: ["Nhận 1 magic", "Di chuyển thêm 1 ô"],
        effectNeed: ["Chỉ khi có 2 lá 'mage'", ""]
    },
    {
        cost: { food: 2, gold: 2, magic: 0 },
        types: ["giant", "warrior"],
        vp: 4,
        name: "Stone Guardian",
        victoryCondition: "Chỉ nhận VP nếu có 1 lá 'giant' trên sân",
        costDiscounts: "Nếu có 1 lá 'warrior', giảm 1 gold",
        effect: ["Gây 3 sát thương cho 1 sinh vật đối phương"],
        effectNeed: [""]
    },
    {
        cost: { food: 1, gold: 1, magic: 1 },
        types: ["mage", "beast"],
        vp: 2,
        name: "Mystic Fox",
        victoryCondition: "",
        costDiscounts: "Nếu có 1 lá 'mage', giảm 1 magic",
        effect: ["Nhận 1 magic"],
        effectNeed: [""]
    },
    {
        cost: { food: 0, gold: 3, magic: 0 },
        types: ["merchant", "giant"],
        vp: 5,
        name: "Giant Trader",
        victoryCondition: "Chỉ nhận VP nếu có 1 lá 'giant' trên sân",
        costDiscounts: "Nếu có 1 lá 'merchant', giảm 1 gold",
        effect: ["Nhận 2 vàng"],
        effectNeed: [""]
    }
];

// 5 lá bài đầu tiên trên tay mỗi người chơi
const STARTING_HAND = CARDS.slice(0, 5);

// Log 5 lá bài đầu tiên ra console để kiểm tra
console.log('5 lá bài khởi đầu:', STARTING_HAND);
// ===== CREATURE CARAVAN - GAME CONFIGURATION =====
// Grid-based map: 6 rows x 31 columns

const GAME_CONFIG = {
    // Game Constants
    GAME: {
        NAME: 'Creature Caravan',
        MAP_ROWS: 6,
        MAP_COLS: 31,
        MIN_PLAYERS: 1,
        MAX_PLAYERS: 6,
        STARTING_POSITIONS: 6, // First column has 6 starting positions
        STARTING_RESOURCES: {
            food: 0,
            magic: 0,
            gold: 1
        },
        INITIAL_HAND_SIZE: 5,
        HAND_SIZE_MAX: 30,
        CARAVAN_SIZE: 8,
        ROUNDS_TOTAL: 15
    },

    // Resources
    RESOURCES: {
        FOOD: { id: 'food', name: '🍖 Food', symbol: '🍖' },
        MAGIC: { id: 'magic', name: '✨ Magic', symbol: '✨' },
        GOLD: { id: 'gold', name: '💰 Gold', symbol: '💰' }
    },

    // Dice Faces
    DICE_FACES: [
        { face: '1', symbol: '⚀' },
        { face: '2', symbol: '⚁' },
        { face: '3', symbol: '⚂' },
        { face: '4', symbol: '⚃' },
        { face: '5', symbol: '⚄' },
        { face: '6', symbol: '⚅' }
    ],

    // Terrain Types for grid cells
    TERRAIN: {
        EMPTY: { name: 'Empty', symbol: '·' },
        FOREST: { name: 'Forest', symbol: '🌲', resources: { food: 1 } },
        MOUNTAIN: { name: 'Mountain', symbol: '⛰️', resources: { magic: 1 } },
        WATER: { name: 'Water', symbol: '💧', resources: { food: 1 } },
        VILLAGE: { name: 'Village', symbol: '🏘️', resources: { gold: 1 } },
        ZOMBIE: { name: 'Zombie Zone', symbol: '💀', zombies: 1 },
        TREASURE: { name: 'Treasure', symbol: '💎', vp: 1 },
        TOWER: { name: 'Tower', symbol: '🏰', resources: { magic: 1 } },
        FINISH: { name: 'Finish', symbol: '🏛️' }
    },

    // Zombies (enemies)
    ZOMBIES: [
        { type: 'weak', emoji: '👻', health: 1, attack: 1, vp: 1 },
        { type: 'normal', emoji: '💀', health: 2, attack: 2, vp: 2 },
        { type: 'strong', emoji: '🧟', health: 3, attack: 3, vp: 3 },
        { type: 'boss', emoji: '👹', health: 5, attack: 4, vp: 5 }
    ],

    // Game States
    GAME_STATES: {
        SETUP: 'setup',
        START_SELECTION: 'start_selection',
        ROUND_START: 'round_start',
        ROLLING: 'rolling',
        PLACING: 'placing',
        EXECUTING: 'executing',
        CREATURES: 'creatures',
        ROUND_END: 'round_end',
        CHECK_WIN: 'check_win'
    },

    // Action Types
    ACTION_TYPES: {
        MOVE: 'move',
        ATTACK: 'attack',
        GATHER: 'gather',
        SPECIAL: 'special'
    }
};

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GAME_CONFIG;
}
window.CARDS = CARDS;