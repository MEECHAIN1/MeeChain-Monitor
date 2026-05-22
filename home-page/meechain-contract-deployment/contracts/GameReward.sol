// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title GameReward
 * @notice ระบบแจกรางวัล MEE Token สำหรับเกม MEE Block Runner
 *         รองรับ: Daily Claim, Activity Score, Reward Pool
 */
contract GameReward is Ownable {

    IERC20 public meeToken;

    // ─── Config ────────────────────────────────────────────────────────────
    uint256 public dailyClaimAmount  = 10 * 1e18;   // 10 MEE ต่อวัน
    uint256 public coinReward        = 1 * 1e18;    // 1 MEE ต่อ 5 เหรียญ
    uint256 public stageReward       = 2 * 1e18;    // 2 MEE ต่อ stage clear
    uint256 public chestReward       = 5 * 1e18;    // 5 MEE ต่อ treasure chest
    uint256 public maxDailyEarn      = 100 * 1e18;  // สูงสุด 100 MEE ต่อวัน

    uint256 public constant CLAIM_COOLDOWN = 1 days;

    // ─── State ─────────────────────────────────────────────────────────────
    mapping(address => uint256) public lastClaimTime;
    mapping(address => uint256) public dailyEarned;      // MEE ที่ได้วันนี้
    mapping(address => uint256) public lastEarnDay;      // วันที่ reset daily cap
    mapping(address => uint256) public totalEarned;      // MEE ที่ได้ทั้งหมด
    mapping(address => uint256) public activityScore;    // score สะสม
    mapping(address => bool)    public banned;

    // ─── Events ────────────────────────────────────────────────────────────
    event RewardSent(address indexed player, uint256 amount, string reason);
    event DailyClaimed(address indexed player, uint256 amount);
    event ActivityRecorded(address indexed player, string eventType, uint256 meeAmount);

    // ─── Errors ────────────────────────────────────────────────────────────
    error CooldownNotOver(uint256 remainingSecs);
    error DailyCapReached(uint256 cap);
    error InsufficientPool(uint256 available);
    error Banned();

    constructor(address _meeToken) Ownable(msg.sender) {
        meeToken = IERC20(_meeToken);
    }

    // ─── Modifiers ─────────────────────────────────────────────────────────
    modifier notBanned() {
        if (banned[msg.sender]) revert Banned();
        _;
    }

    // ─── Internal ──────────────────────────────────────────────────────────
    function _resetDailyIfNeeded(address player) internal {
        uint256 today = block.timestamp / 1 days;
        if (lastEarnDay[player] < today) {
            dailyEarned[player] = 0;
            lastEarnDay[player] = today;
        }
    }

    function _sendReward(address player, uint256 amount, string memory reason) internal {
        _resetDailyIfNeeded(player);
        uint256 remaining = maxDailyEarn - dailyEarned[player];
        if (remaining == 0) revert DailyCapReached(maxDailyEarn);
        uint256 actual = amount > remaining ? remaining : amount;
        if (meeToken.balanceOf(address(this)) < actual) revert InsufficientPool(meeToken.balanceOf(address(this)));

        dailyEarned[player] += actual;
        totalEarned[player] += actual;
        meeToken.transfer(player, actual);
        emit RewardSent(player, actual, reason);
    }

    // ─── Daily Claim ───────────────────────────────────────────────────────
    function dailyClaim() external notBanned {
        uint256 elapsed = block.timestamp - lastClaimTime[msg.sender];
        if (elapsed < CLAIM_COOLDOWN) revert CooldownNotOver(CLAIM_COOLDOWN - elapsed);
        lastClaimTime[msg.sender] = block.timestamp;
        _sendReward(msg.sender, dailyClaimAmount, "daily_claim");
        emit DailyClaimed(msg.sender, dailyClaimAmount);
    }

    // ─── Game Activity Rewards (เรียกโดย server/owner เท่านั้น) ───────────
    function rewardCoin(address player, uint256 coins) external onlyOwner {
        uint256 amt = coinReward * coins;
        _sendReward(player, amt, "coin_collected");
        activityScore[player] += coins * 5;
        emit ActivityRecorded(player, "coin_collected", amt);
    }

    function rewardStageClear(address player) external onlyOwner {
        _sendReward(player, stageReward, "stage_clear");
        activityScore[player] += 20;
        emit ActivityRecorded(player, "stage_clear", stageReward);
    }

    function rewardChest(address player) external onlyOwner {
        _sendReward(player, chestReward, "treasure_chest");
        activityScore[player] += 50;
        emit ActivityRecorded(player, "treasure_chest", chestReward);
    }

    function rewardCustom(address player, uint256 amount, string calldata reason) external onlyOwner {
        _sendReward(player, amount, reason);
        emit ActivityRecorded(player, reason, amount);
    }

    // ─── Auto-distribute (batch) ────────────────────────────────────────────
    function distributeToAll(
        address[] calldata players,
        uint256[] calldata amounts
    ) external onlyOwner {
        require(players.length == amounts.length, "Length mismatch");
        for (uint256 i = 0; i < players.length; i++) {
            if (!banned[players[i]]) {
                _sendReward(players[i], amounts[i], "auto_distribute");
            }
        }
    }

    // ─── View ──────────────────────────────────────────────────────────────
    function canClaim(address player) external view returns (bool ok, uint256 remainingSecs) {
        uint256 elapsed = block.timestamp - lastClaimTime[player];
        ok = elapsed >= CLAIM_COOLDOWN;
        remainingSecs = ok ? 0 : CLAIM_COOLDOWN - elapsed;
    }

    function poolBalance() external view returns (uint256) {
        return meeToken.balanceOf(address(this));
    }

    function playerStats(address player) external view returns (
        uint256 _totalEarned,
        uint256 _activityScore,
        uint256 _dailyEarned,
        uint256 _lastClaim,
        bool _canClaimNow
    ) {
        _totalEarned    = totalEarned[player];
        _activityScore  = activityScore[player];
        _dailyEarned    = dailyEarned[player];
        _lastClaim      = lastClaimTime[player];
        uint256 elapsed = block.timestamp - lastClaimTime[player];
        _canClaimNow    = elapsed >= CLAIM_COOLDOWN;
    }

    // ─── Admin ─────────────────────────────────────────────────────────────
    function setRewards(
        uint256 _daily, uint256 _coin, uint256 _stage, uint256 _chest, uint256 _maxDaily
    ) external onlyOwner {
        dailyClaimAmount = _daily;
        coinReward       = _coin;
        stageReward      = _stage;
        chestReward      = _chest;
        maxDailyEarn     = _maxDaily;
    }

    function setBanned(address player, bool _banned) external onlyOwner {
        banned[player] = _banned;
    }

    function withdrawToken(address to, uint256 amount) external onlyOwner {
        meeToken.transfer(to, amount);
    }

    // รับ token เข้า pool ได้โดยตรง
    receive() external payable {}
}
