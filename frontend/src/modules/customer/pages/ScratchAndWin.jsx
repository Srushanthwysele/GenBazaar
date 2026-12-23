import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ensureTodayScratchReward,
  getCustomerScratchRewardSummary,
  getCustomerScratchRewards,
  getScratchRewardStatus,
  revealCustomerScratchReward,
} from "../../../services/scratchRewards.js";
import { getCustomerRewardsHubSummary } from "../../../services/rewardsHub.js";
import { formatCurrency } from "../../../services/cartPricing.js";
import "./ScratchAndWin.css";

const confettiColors = ["#4a5a3a", "#c99c3b", "#fff1c9", "#d9c985", "#fff9ee"];

function RewardGift({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M10 27h44v30H10z" fill="currentColor" />
      <path d="M7 20h50v12H7z" fill="currentColor" />
      <path d="M29 20h8v37h-8z" fill="#fff1c9" />
      <path d="M32 20c-11 0-19-2-19-9 0-5 5-7 9-5 5 2 8 9 10 14Z" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 20c11 0 19-2 19-9 0-5-5-7-9-5-5 2-8 9-10 14Z" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function CoinIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="#dcae3e" stroke="#a97718" strokeWidth="3" />
      <circle cx="32" cy="32" r="21" stroke="#fff1c9" strokeWidth="2" />
      <path d="M37 20c-2-2-5-3-8-2-6 1-7 7-1 10l8 3c6 2 5 9-1 12-4 2-9 1-12-2m8-24v30" stroke="#80580f" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

function ScratchRewardCanvas({ reward }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = canvas?.parentElement;
    if (!canvas || !frame) return undefined;

    function paintReward() {
      const bounds = frame.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const scale = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = Math.round(bounds.width * scale);
      canvas.height = Math.round(bounds.height * scale);
      const context = canvas.getContext("2d");
      if (!context) return;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, bounds.width, bounds.height);
      const center = bounds.width / 2;
      const iconY = bounds.height * .36;

      if (reward.rewardType === "coins") {
        [-38, 0, 38].forEach((offset, index) => {
          const x = center + offset;
          const y = iconY + (index === 1 ? -5 : 4);
          context.beginPath();
          context.arc(x, y, 24, 0, Math.PI * 2);
          context.fillStyle = "#dcae3e";
          context.fill();
          context.lineWidth = 2;
          context.strokeStyle = "#a97718";
          context.stroke();
          context.beginPath();
          context.arc(x, y, 17, 0, Math.PI * 2);
          context.strokeStyle = "#fff1c9";
          context.stroke();
        });
      } else {
        context.fillStyle = "#4a5a3a";
        context.fillRect(center - 43, iconY - 5, 86, 47);
        context.fillStyle = "#c99c3b";
        context.fillRect(center - 49, iconY - 17, 98, 16);
        context.fillRect(center - 6, iconY - 17, 12, 59);
        context.strokeStyle = "#c99c3b";
        context.lineWidth = 4;
        context.beginPath();
        context.ellipse(center - 11, iconY - 25, 12, 8, -.45, 0, Math.PI * 2);
        context.ellipse(center + 11, iconY - 25, 12, 8, .45, 0, Math.PI * 2);
        context.stroke();
      }

      context.textAlign = "center";
      context.fillStyle = "#4a5a3a";
      context.font = "700 34px Georgia, serif";
      context.fillText(reward.rewardLabel, center, bounds.height * .68);
      context.fillStyle = "#716845";
      context.font = "500 12px DM Sans, sans-serif";
      context.fillText(reward.title, center, bounds.height * .78);
      context.fillStyle = "#b28a31";
      context.font = "16px Georgia, serif";
      context.fillText("✦", 29, 34);
      context.fillText("✦", bounds.width - 29, bounds.height - 29);
    }

    paintReward();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(paintReward);
    observer?.observe(frame);
    window.addEventListener("resize", paintReward);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", paintReward);
    };
  }, [reward]);

  return <canvas ref={canvasRef} className="scratch-reward-canvas" aria-hidden="true" />;
}

function ScratchCanvas({ onReveal }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const previousPointRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = canvas?.parentElement;
    if (!canvas || !frame) return undefined;

    function paintCoating() {
      const bounds = frame.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const scale = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = Math.round(bounds.width * scale);
      canvas.height = Math.round(bounds.height * scale);
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const gradient = context.createLinearGradient(0, 0, bounds.width, bounds.height);
      gradient.addColorStop(0, "#fff1c9");
      gradient.addColorStop(0.5, "#e4c36b");
      gradient.addColorStop(1, "#c99c3b");
      context.fillStyle = gradient;
      context.fillRect(0, 0, bounds.width, bounds.height);
      context.strokeStyle = "rgba(255, 249, 238, .62)";
      context.lineWidth = 1;
      for (let x = 14; x < bounds.width; x += 22) {
        for (let y = 14; y < bounds.height; y += 22) {
          context.beginPath();
          context.arc(x, y, 1.15, 0, Math.PI * 2);
          context.stroke();
        }
      }
      context.textAlign = "center";
      context.fillStyle = "#4a5a3a";
      context.font = "800 14px DM Sans, sans-serif";
      context.letterSpacing = "2px";
      context.fillText("SCRATCH HERE", bounds.width / 2, bounds.height / 2 - 3);
      context.font = "500 10px DM Sans, sans-serif";
      context.fillStyle = "rgba(74, 90, 58, .78)";
      context.fillText("A LITTLE SCRATCH. A LOVELY SURPRISE.", bounds.width / 2, bounds.height / 2 + 19);
    }

    paintCoating();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(paintCoating);
    observer?.observe(frame);
    window.addEventListener("resize", paintCoating);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", paintCoating);
    };
  }, []);

  function getPoint(event) {
    const bounds = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function scratchTo(point) {
    const context = canvasRef.current?.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    context.globalCompositeOperation = "destination-out";
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = 46;
    context.beginPath();
    const previous = previousPointRef.current || point;
    context.moveTo(previous.x, previous.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    previousPointRef.current = point;
  }

  function scratchPercentage() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !context) return 0;
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    let sampled = 0;
    const stride = 16;
    for (let pixel = 3; pixel < pixels.length; pixel += stride * 4) {
      sampled += 1;
      if (pixels[pixel] < 32) cleared += 1;
    }
    return sampled ? cleared / sampled : 0;
  }

  function startScratch(event) {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    drawingRef.current = true;
    previousPointRef.current = null;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    scratchTo(getPoint(event));
  }

  function continueScratch(event) {
    if (!drawingRef.current) return;
    event.preventDefault();
    scratchTo(getPoint(event));
  }

  function endScratch(event) {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    previousPointRef.current = null;
    if (event.pointerId !== undefined && event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (scratchPercentage() >= 0.6) onReveal();
  }

  return (
    <canvas
      ref={canvasRef}
      className="scratch-canvas"
      aria-hidden="true"
      onPointerDown={startScratch}
      onPointerMove={continueScratch}
      onPointerUp={endScratch}
      onPointerCancel={endScratch}
    />
  );
}

function RewardDetails({ reward, copied, coinBalance, onCopy, onShop, onViewRewards }) {
  const isCoinReward = reward.rewardType === "coins";
  return (
    <section className={`scratch-reward-details${isCoinReward ? " is-coins" : " is-coupon"}`} aria-live="polite">
      <div className="scratch-reward-heading">
        <span className="scratch-success-mark" aria-hidden="true">✓</span>
        <div><span className="scratch-eyebrow">A little reward for you</span><h2>Congratulations!</h2></div>
      </div>
      {isCoinReward ? (
        <>
          <div className="scratch-coin-reveal">
            <div className="scratch-coin-stack" aria-hidden="true">
              <CoinIcon /><CoinIcon /><CoinIcon />
            </div>
            <p>You earned <strong>{reward.coins} DailyMrt Coins</strong></p>
            <div className="scratch-balance-target">
              <span><CoinIcon /> My coin balance</span>
              <strong>{coinBalance} coins</strong>
            </div>
          </div>
          <p className="scratch-coin-confirmation" role="status">Your coins have been added to your rewards balance.</p>
          <div className="scratch-reward-actions">
            <button type="button" className="button primary" onClick={onViewRewards}>View My Rewards</button>
          </div>
          <small className="scratch-coin-note">Coins have no cash value and cannot be redeemed in this demo.</small>
        </>
      ) : (
        <>
          <p className="scratch-won-copy">You won <strong>{reward.title}.</strong></p>
          <span className="scratch-demo-label">DEMO COUPON</span>
          <dl className="scratch-terms">
            <div><dt>Coupon code</dt><dd><code>{reward.code}</code></dd></div>
            {Number.isFinite(reward.minimumSubtotal) && <div><dt>Minimum order</dt><dd>{reward.minimumSubtotal ? formatCurrency(reward.minimumSubtotal) : "No minimum"}</dd></div>}
            {reward.eligibleCategoryLabel && <div><dt>Eligible products</dt><dd>{reward.eligibleCategoryLabel}</dd></div>}
            {reward.expiresAt && <div><dt>Valid until</dt><dd>{dateLabel(reward.expiresAt)}</dd></div>}
          </dl>
          {reward.demoRuleDescription && <p className="scratch-demo-rule">{reward.demoRuleDescription}</p>}
          <div className="scratch-reward-actions">
            <button type="button" className="button secondary" onClick={onCopy}>{copied ? "Copied ✓" : "Copy Coupon"}</button>
            <button type="button" className="button primary" onClick={onShop}>Shop Now</button>
          </div>
        </>
      )}
    </section>
  );
}

export function MyRewardsSection({ user }) {
  const [summary, setSummary] = useState({ coinBalance: 0, coinHistory: [], earnedRewards: [], referral: { rewards: [] } });
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    try {
      const rewards = getCustomerRewardsHubSummary(user.id);
      setSummary({ ...rewards.scratch, coinBalance: rewards.coinBalance, referral: rewards.referral });
      setFeedback("");
    } catch {
      setFeedback("We couldn’t load your saved rewards. Please refresh and try again.");
    }
  }, [user.id]);

  return (
    <section className="account-section scratch-my-rewards">
      <div className="account-section-heading">
        <div><span className="eyebrow">Scratch &amp; Win</span><h2>My Rewards &amp; Coins</h2><p>Your earned demo rewards and DailyMrt coin history.</p></div>
        <Link className="button secondary" to="/scratch-and-win">Play today’s card</Link>
      </div>
      {feedback && <p className="scratch-feedback" role="alert">{feedback}</p>}
      <section className="scratch-coin-balance" aria-label="DailyMrt coin balance">
        <span className="scratch-coin-balance-icon"><CoinIcon /></span>
        <div><span>Total earned coins</span><strong>{summary.coinBalance}</strong><small>Available coins · redemption is not enabled</small></div>
        <span className="scratch-coin-no-cash">No cash conversion</span>
      </section>
      <div className="scratch-reward-history">
        <div className="scratch-history-heading"><h3>Reward history</h3><Link to="/vouchers">View My Vouchers &amp; Coupons</Link></div>
        {summary.earnedRewards.length ? (
          <ul>
            {[...summary.earnedRewards].reverse().map((reward) => (
              <li key={`${reward.day}-${reward.rewardType}`}>
                <span className={`scratch-history-icon${reward.rewardType === "coins" ? " is-coin" : ""}`}>
                  {reward.rewardType === "coins" ? <CoinIcon /> : <RewardGift />}
                </span>
                <span><strong>{reward.title}</strong><small>{dateLabel(reward.earnedAt || reward.revealedAt)} · Scratch &amp; Win</small></span>
                {reward.rewardType === "coins"
                  ? <b>+{reward.coins} coins</b>
                  : <span className={`scratch-status is-${getScratchRewardStatus(reward)}`}>{getScratchRewardStatus(reward)}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <div className="scratch-rewards-empty">
            <RewardGift />
            <h3>No rewards just yet</h3>
            <p>Scratch today’s card to start your reward history.</p>
            <Link className="button primary" to="/scratch-and-win">Scratch &amp; Win</Link>
          </div>
        )}
      </div>
      {summary.referral.rewards.length > 0 && <div className="scratch-reward-history">
        <div className="scratch-history-heading"><h3>Refer &amp; Earn history</h3><Link to="/refer-and-earn">View referrals</Link></div>
        <ul>{[...summary.referral.rewards].reverse().map((reward) => (
          <li key={reward.id}>
            <span className="scratch-history-icon is-coin"><CoinIcon /></span>
            <span><strong>{reward.title}</strong><small>{dateLabel(reward.earnedAt)} · Refer &amp; Earn · demo only</small></span>
            <b>+{reward.coins} coins</b>
          </li>
        ))}</ul>
      </div>}
      <p className="scratch-demo-note">Demo rewards are saved in this browser. Coin redemption is disabled; production balances require backend validation.</p>
    </section>
  );
}

export function MyCouponsSection({ user, onApplyCoupon }) {
  const [coupons, setCoupons] = useState([]);
  const [feedback, setFeedback] = useState("");
  const [copiedCode, setCopiedCode] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    try {
      setCoupons(getCustomerScratchRewards(user.id).filter((reward) => reward.rewardType === "coupon" && reward.revealedAt));
      setFeedback("");
    } catch {
      setFeedback("We couldn’t load your saved coupons. Please refresh and try again.");
    }
  }, [user.id]);

  async function copyCoupon(code) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setFeedback(`${code} copied.`);
    } catch {
      setFeedback("We couldn’t copy this coupon. You can select and copy the code manually.");
    }
  }

  return (
    <section className="account-section scratch-my-coupons">
      <div className="account-section-heading">
        <div><span className="eyebrow">Earned rewards</span><h2>My Coupons</h2><p>Coupons you have actually revealed through the demo promotion.</p></div>
        <Link className="button secondary" to="/scratch-and-win">Scratch today’s card</Link>
      </div>
      {feedback && <p className="scratch-feedback" role="status">{feedback}</p>}
      {coupons.length ? (
        <div className="scratch-saved-rewards">
          {[...coupons].reverse().map((coupon) => {
            const status = getScratchRewardStatus(coupon);
            return (
              <article className="scratch-saved-reward" key={coupon.code}>
                <div className="scratch-saved-reward-top">
                  <span className="scratch-reward-stamp"><RewardGift /></span>
                  <span className={`scratch-status is-${status}`}>{status}</span>
                </div>
                <span className="scratch-eyebrow">Scratch &amp; Win · Demo coupon</span>
                <h3>{coupon.title}</h3>
                <code>{coupon.code}</code>
                {coupon.demoRuleDescription && <p>{coupon.demoRuleDescription}</p>}
                {coupon.expiresAt && <p>Expires {dateLabel(coupon.expiresAt)}</p>}
                <div className="scratch-saved-actions">
                  <button type="button" className="button secondary" onClick={() => copyCoupon(coupon.code)}>{copiedCode === coupon.code ? "Copied ✓" : "Copy Coupon"}</button>
                  <button
                    type="button"
                    className="button primary"
                    disabled={status !== "available"}
                    onClick={() => { onApplyCoupon(coupon.code); navigate("/shop"); }}
                  >
                    Shop Now
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="scratch-rewards-empty">
          <RewardGift />
          <h3>No earned coupons yet</h3>
          <p>Scratch &amp; Win may reveal coins or a coupon. Any coupon you earn will be saved here.</p>
          <Link className="button primary" to="/scratch-and-win">Scratch &amp; Win</Link>
        </div>
      )}
      <p className="scratch-demo-note">Only revealed coupons appear here. Demo coupons are not production-backed.</p>
    </section>
  );
}

export default function ScratchAndWinPage({ user, setCouponCode }) {
  const [reward, setReward] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [justRevealed, setJustRevealed] = useState(false);
  const [coinBalance, setCoinBalance] = useState(0);
  const navigate = useNavigate();
  const isCustomer = user?.role === "customer" && user?.id != null;
  const isRevealed = Boolean(reward?.revealedAt);

  useEffect(() => {
    setReward(null);
    setError("");
    setCopied(false);
    setJustRevealed(false);
    setCoinBalance(0);
    if (!isCustomer) return;
    try {
      setReward(ensureTodayScratchReward(user.id).reward);
      setCoinBalance(getCustomerScratchRewardSummary(user.id).coinBalance);
    } catch {
      setError("We couldn’t load today’s scratch card. Please refresh and try again.");
    }
  }, [isCustomer, user?.id]);

  function revealReward() {
    if (!reward || !isCustomer || isRevealed) return;
    try {
      const revealed = revealCustomerScratchReward(user.id, reward.day);
      setReward(revealed);
      setJustRevealed(true);
      setCoinBalance(getCustomerScratchRewardSummary(user.id).coinBalance);
      setError("");
    } catch {
      setError("We couldn’t save your reward. Please refresh to check your saved rewards.");
    }
  }

  async function copyCoupon() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(reward.code);
      setCopied(true);
    } catch {
      setError("We couldn’t copy this coupon. You can select and copy the code manually.");
    }
  }

  function shopWithReward() {
    if (reward?.rewardType === "coupon") setCouponCode(reward.code);
    navigate("/shop");
  }

  return (
    <main className="scratch-page">
      <section className="scratch-hero" aria-labelledby="scratch-title">
        <div className="scratch-decoration scratch-decoration-left" aria-hidden="true"><RewardGift /></div>
        <div className="scratch-decoration scratch-decoration-right" aria-hidden="true"><CoinIcon /></div>
        <div className="scratch-particles" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
        <div className="scratch-heading">
          <span className="scratch-eyebrow">A DailyMrt festive surprise</span>
          <h1 id="scratch-title">SCRATCH &amp; WIN</h1>
          <p className="scratch-tagline">A little scratch. A lovely surprise!</p>
          <p className="scratch-supporting-copy">Reveal your daily reward and enjoy extra savings.</p>
        </div>

        {!isCustomer ? (
          <section className="scratch-signin-card">
            <span className="scratch-signin-icon"><RewardGift /></span>
            <h2>Your daily surprise awaits!</h2>
            <p>Sign in with a customer account to claim one free scratch card each day.</p>
            <Link className="button primary" to="/login/customer" state={{ message: "Sign in to play Scratch & Win", returnTo: "/scratch-and-win" }}>Sign in to continue</Link>
            <small>No payment required. Demo promotion only.</small>
          </section>
        ) : error && !reward ? (
          <p className="scratch-error" role="alert">{error}</p>
        ) : reward ? (
          <div className={`scratch-play-area${isRevealed ? " is-revealed" : ""}`}>
            <div className="scratch-card-shell">
              <div className="scratch-card-frame">
                <ScratchRewardCanvas reward={reward} />
                {!isRevealed && <ScratchCanvas onReveal={revealReward} />}
                {!isRevealed && <span className="scratch-hand" aria-hidden="true">☝</span>}
                {!isRevealed && <span className="scratch-corner-mark" aria-hidden="true">✦</span>}
              </div>
              <div className="scratch-card-caption"><span>DAILYMRT · DAILY SURPRISE</span><span>NO PURCHASE REQUIRED</span></div>
            </div>
            {!isRevealed ? (
              <div className="scratch-instructions">
                <p>Scratch with your finger or mouse to uncover your surprise.</p>
                <button type="button" className="button primary" onClick={revealReward}>Reveal Reward</button>
                <small>Your daily card and reward history are saved to this browser.</small>
              </div>
            ) : (
              <>
                {justRevealed && <div className="scratch-confetti" aria-hidden="true">{Array.from({ length: 22 }, (_, index) => <i key={index} style={{ "--confetti-index": index, "--confetti-color": confettiColors[index % confettiColors.length] }} />)}</div>}
                <p className="scratch-already-message" role="status">
                  {justRevealed
                    ? "Today’s reward is saved to your account. Come back tomorrow for another card."
                    : "You’ve already scratched today’s card. Your reward is safely saved in My Rewards."}
                </p>
                {justRevealed && reward.rewardType === "coins" && (
                  <div className="scratch-coin-flight" aria-hidden="true"><i /><i /><i /><i /><i /></div>
                )}
                <RewardDetails
                  reward={reward}
                  copied={copied}
                  coinBalance={coinBalance}
                  onCopy={copyCoupon}
                  onShop={shopWithReward}
                  onViewRewards={() => navigate("/account#rewards")}
                />
              </>
            )}
          </div>
        ) : null}
        {error && reward && <p className="scratch-error" role="alert">{error}</p>}
        <p className="scratch-disclaimer">Demo rewards only · No charge to scratch · One card per customer per day</p>
      </section>
    </main>
  );
}
