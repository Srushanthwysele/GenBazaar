import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArrowRight,
  BadgePercent,
  Check,
  ChevronLeft,
  CircleHelp,
  Copy,
  MapPin,
  PackageCheck,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  UsersRound,
  Vote,
  X,
} from "lucide-react";
import { Link, NavLink, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { getProducts } from "../../../services/productService.js";
import { mapDatabaseProduct } from "../../../services/catalogueMapper.js";
import { getCustomerAddresses } from "../../../services/customerService.js";
import {
  addGroupCartItem,
  archiveShoppingGroup,
  checkoutShoppingGroup,
  closeGroupPoll,
  createGroupInvitation,
  createGroupPoll,
  createShoppingGroup,
  discoverShoppingGroups,
  getGroupCart,
  getGroupOrders,
  getGroupPolls,
  getGroupRecommendations,
  getGroupSavings,
  getShoppingGroup,
  getShoppingGroups,
  joinPublicShoppingGroup,
  joinShoppingGroup,
  leaveShoppingGroup,
  quoteShoppingGroupCheckout,
  removeGroupCartItem,
  updateGroupCartItem,
  voteOnGroupPoll,
} from "../../../services/shoppingGroups.js";
import "./ShoppingCircles.css";

const CIRCLE_TYPES = [
  ["FAMILY", "Family circle"],
  ["FRIENDS", "Friends circle"],
  ["NEIGHBOURHOOD", "Neighbourhood circle"],
  ["OFFICE", "Office circle"],
  ["CUSTOM", "Custom circle"],
];

const formatPrice = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

function titleCase(value = "") {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function circleErrorMessage(error, fallback) {
  if (error?.status === 401) {
    return "Your customer session has expired. Sign in again to use Shopping Circles.";
  }
  return error instanceof Error ? error.message : fallback;
}

function isRetryableError(error) {
  return error?.retryable === true || error?.status === 408 || error?.status === 429;
}

function CircleProgress({ progress, compact = false }) {
  if (!progress) return null;
  return (
    <div className={`circle-progress${compact ? " is-compact" : ""}`}>
      <div className="circle-progress-label">
        <span>
          {!progress.hasTiers
            ? "Group discounts unavailable"
            : progress.nextDiscountPercent
            ? `${progress.nextDiscountPercent}% group discount`
            : "Top group discount unlocked"}
        </span>
        <strong>
          {!progress.hasTiers
            ? "Try again later"
            : progress.amountToNext > 0
            ? `${formatPrice(progress.amountToNext)} to go`
            : "Unlocked"}
        </strong>
      </div>
      <div
        className="circle-progress-track"
        role="progressbar"
        aria-valuenow={Math.round(progress.percent)}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label="Progress towards next group discount"
      >
        <span style={{ width: `${progress.percent}%` }} />
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon = CircleHelp, title, children, action }) {
  return (
    <div className="circle-empty">
      <span className="circle-empty-icon"><Icon size={24} /></span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

function CircleCard({ circle }) {
  return (
    <Link className="circle-card" to={`/shopping-circles/${circle.id}`}>
      <div className="circle-card-icon"><UsersRound size={21} /></div>
      <div className="circle-card-title">
        <span>{titleCase(circle.type)}</span>
        <h3>{circle.name}</h3>
      </div>
      <span className="circle-card-members">{circle.memberCount} members</span>
      <CircleProgress compact progress={circle.cart?.progress} />
      <span className="circle-card-footer">
        {formatPrice(circle.cart?.subtotal)} combined <ArrowRight size={16} />
      </span>
    </Link>
  );
}

function CircleNavigation({ groupId }) {
  const links = [
    ["Overview", `/shopping-circles/${groupId}`],
    ["Shared cart", `/shopping-circles/${groupId}/cart`],
    ["Polls", `/shopping-circles/${groupId}/polls`],
    ["Group deals", `/shopping-circles/${groupId}/deals`],
    ["Checkout", `/shopping-circles/${groupId}/checkout`],
  ];
  return (
    <nav className="circle-subnav" aria-label="Shopping circle">
      {links.map(([label, to]) => (
        <NavLink end={label === "Overview"} key={label} to={to}>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function ShoppingCircles({ user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { groupId } = useParams();
  const [searchParams] = useSearchParams();
  const [groups, setGroups] = useState([]);
  const [group, setGroup] = useState(null);
  const [cart, setCart] = useState(null);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [polls, setPolls] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [savings, setSavings] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retryableError, setRetryableError] = useState(false);
  const [retryAction, setRetryAction] = useState(null);
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [areaCode, setAreaCode] = useState(user?.addresses?.[0]?.pinCode ?? "");
  const [discoveredGroups, setDiscoveredGroups] = useState([]);
  const [hasSearchedArea, setHasSearchedArea] = useState(false);
  const [invitationCode, setInvitationCode] = useState(searchParams.get("code") ?? "");
  const [newInviteCode, setNewInviteCode] = useState(
    location.state?.invitationCode ?? "",
  );
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState("");
  const [selectedProductCategory, setSelectedProductCategory] = useState("");
  const [selectedVariants, setSelectedVariants] = useState({});
  const [form, setForm] = useState({
    name: "",
    type: "FAMILY",
    description: "",
    isPublic: false,
    deliveryAreaCode: user?.addresses?.[0]?.pinCode ?? "",
    deliveryAreaLabel: "",
    targetAmount: "1000",
  });

  const parts = useMemo(
    () => location.pathname.replace(/^\/shopping-circles\/?/, "").split("/").filter(Boolean),
    [location.pathname],
  );
  const rootPages = new Set(["create", "join", "discover", "orders", "savings"]);
  const page = parts.length === 0 ? "dashboard" : rootPages.has(parts[0]) ? parts[0] : parts[1] ?? "overview";
  const isGroupPage = Boolean(groupId);
  const refreshPage = () => setRefresh((value) => value + 1);
  const retryFailedRequest = () => {
    const action = retryAction;
    setRetryAction(null);
    if (action) void action();
    else refreshPage();
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      setError("");
      setRetryableError(false);
      setRetryAction(null);
      setLoading(true);
      try {
        if (page === "dashboard") {
          const result = await getShoppingGroups();
          if (active) setGroups(result);
        } else if (page === "discover") {
          setDiscoveredGroups([]);
        } else if (page === "orders") {
          const result = await getGroupOrders();
          if (active) setOrders(result);
        } else if (page === "savings") {
          const result = await getGroupSavings();
          if (active) setSavings(result);
        } else if (isGroupPage && groupId) {
          const result = await getShoppingGroup(groupId);
          if (!active) return;
          setGroup(result);
          if (result.isMember) {
            if (["overview", "cart", "checkout", "deals"].includes(page)) {
              setCart(await getGroupCart(groupId));
            }
            if (page === "polls") setPolls(await getGroupPolls(groupId));
            if (page === "deals") {
              const recommended = await getGroupRecommendations(groupId);
              setRecommendations(recommended.items);
            }
            if (page === "checkout" && result.isOwner) {
              const savedAddresses = await getCustomerAddresses();
              if (active) {
                setAddresses(savedAddresses);
                setSelectedAddressId(
                  savedAddresses.find((address) => address.isDefault)?.id ??
                    savedAddresses[0]?.id ??
                    "",
                );
              }
            }
          }
        }
      } catch (loadError) {
        if (active) {
          setError(circleErrorMessage(loadError, "Could not load shopping circles."));
          const canRetry = isRetryableError(loadError);
          setRetryableError(canRetry);
          if (canRetry) setRetryAction(() => refreshPage);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [groupId, isGroupPage, page, refresh]);

  useEffect(() => {
    if (page !== "cart") return undefined;
    let active = true;
    setProductsLoading(true);
    getProducts({
      page: 1,
      limit: 48,
      category: selectedProductCategory || "grocery-essentials",
      availability: "in_stock",
    })
      .then((result) => {
        if (active) setProducts((result.items ?? []).map(mapDatabaseProduct));
      })
      .catch((loadError) => {
        if (active) {
          setError(circleErrorMessage(loadError, "Products are temporarily unavailable."));
          const canRetry = isRetryableError(loadError);
          setRetryableError(canRetry);
          if (canRetry) setRetryAction(() => refreshPage);
        }
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, refresh, selectedProductCategory]);

  useEffect(() => {
    if (!isGroupPage || !group?.isMember || !groupId || !["cart", "polls", "deals"].includes(page)) {
      return undefined;
    }
    let active = true;
    let timer;
    let pollingError = false;
    const poll = async () => {
      try {
        if (page === "cart") setCart(await getGroupCart(groupId));
        if (page === "polls") setPolls(await getGroupPolls(groupId));
        if (page === "deals") {
          const result = await getGroupRecommendations(groupId);
          setRecommendations(result.items);
        }
        if (pollingError) {
          setError("");
          setRetryableError(false);
          pollingError = false;
        }
      } catch (pollError) {
        pollingError = true;
        setError(
          pollError instanceof Error
            ? `Live circle updates are temporarily unavailable: ${circleErrorMessage(pollError, "Please retry.")}`
            : "Live circle updates are temporarily unavailable.",
        );
        const canRetry = isRetryableError(pollError);
        setRetryableError(canRetry);
        if (canRetry) setRetryAction(() => refreshPage);
      } finally {
        if (active) timer = window.setTimeout(poll, 6000);
      }
    };
    timer = window.setTimeout(poll, 6000);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [group?.isMember, groupId, isGroupPage, page]);

  useEffect(() => {
    if (page !== "checkout" || !group?.isOwner || !groupId || !selectedAddressId) {
      setQuote(null);
      return;
    }
    let active = true;
    setQuote(null);
    quoteShoppingGroupCheckout(groupId, selectedAddressId)
      .then((result) => {
        if (active) setQuote(result);
      })
      .catch((quoteError) => {
        if (active) {
          setError(circleErrorMessage(quoteError, "A checkout quote could not be calculated."));
          const canRetry = isRetryableError(quoteError);
          setRetryableError(canRetry);
          if (canRetry) setRetryAction(() => refreshPage);
        }
      });
    return () => {
      active = false;
    };
  }, [group?.isOwner, groupId, page, selectedAddressId, refresh]);

  const runAction = async (action) => {
    setBusy(true);
    setError("");
    setRetryableError(false);
    setRetryAction(null);
    setNotice("");
    try {
      await action();
    } catch (actionError) {
      setError(circleErrorMessage(actionError, "That action could not be completed."));
      const canRetry = isRetryableError(actionError);
      setRetryableError(canRetry);
      if (canRetry) setRetryAction(() => () => runAction(action));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCircle = (event) => {
    event.preventDefault();
    void runAction(async () => {
      const created = await createShoppingGroup({
        ...form,
        targetAmount: Number(form.targetAmount),
      });
      navigate(`/shopping-circles/${created.id}`, {
        state: { invitationCode: created.invitationCode },
      });
      setRefresh((value) => value + 1);
    });
  };

  const handleJoinByCode = (event) => {
    event.preventDefault();
    void runAction(async () => {
      const joined = await joinShoppingGroup(invitationCode.trim());
      navigate(`/shopping-circles/${joined.id}`);
    });
  };

  const handleDiscover = (event) => {
    event.preventDefault();
    void runAction(async () => {
      setDiscoveredGroups(await discoverShoppingGroups(areaCode.trim()));
      setHasSearchedArea(true);
    });
  };

  const handleCopyInvite = async (code) => {
    const link = `${window.location.origin}/shopping-circles/join?code=${encodeURIComponent(code)}`;
    await navigator.clipboard.writeText(link);
    setNotice("Invitation link copied. It expires automatically.");
  };

  const changeContribution = async (item, contribution, delta) => {
    if (!groupId) return;
    await runAction(async () => {
      const quantity = contribution.quantity + delta;
      if (quantity <= 0) {
        setCart(await removeGroupCartItem(groupId, item.id));
      } else {
        setCart(await updateGroupCartItem(groupId, item.id, quantity));
      }
    });
  };

  const handleAddProduct = async (product, explicitVariantId) => {
    if (!groupId) return;
    await runAction(async () => {
      const variantId = explicitVariantId ?? selectedVariants[product.id];
      setCart(await addGroupCartItem(groupId, product.id, 1, variantId));
    });
  };

  const handleCreatePoll = (event) => {
    event.preventDefault();
    if (!groupId) return;
    void runAction(async () => {
      const options = pollOptions.split(/\r?\n/).map((option) => option.trim()).filter(Boolean);
      setPolls(await createGroupPoll(groupId, pollQuestion, options));
      setPollQuestion("");
      setPollOptions("");
    });
  };

  const handleVote = (pollId, optionId) => {
    if (!groupId) return;
    void runAction(async () => setPolls(await voteOnGroupPoll(groupId, pollId, optionId)));
  };

  const handleClosePoll = (pollId) => {
    if (!groupId) return;
    void runAction(async () => setPolls(await closeGroupPoll(groupId, pollId)));
  };

  const handleInvite = () => {
    if (!groupId) return;
    void runAction(async () => {
      const invitation = await createGroupInvitation(groupId);
      setNewInviteCode(invitation.code);
      await handleCopyInvite(invitation.code);
    });
  };

  const handleJoinPublic = () => {
    if (!groupId || !areaCode.match(/^\d{6}$/)) {
      setError("Enter the six-digit delivery area used to discover this circle.");
      return;
    }
    void runAction(async () => {
      await joinPublicShoppingGroup(groupId, areaCode);
      refreshPage();
    });
  };

  const handleCheckout = (event) => {
    event.preventDefault();
    if (!groupId || !selectedAddressId) {
      setError("Choose a saved delivery address to continue.");
      return;
    }
    void runAction(async () => {
      const order = await checkoutShoppingGroup(groupId, {
        addressId: selectedAddressId,
        requestId: crypto.randomUUID(),
        recipientName: user?.name ?? "",
        recipientPhone: user?.phoneNumber ?? "",
        paymentMethod: "CASH_ON_DELIVERY",
      });
      navigate("/shopping-circles/orders", {
        state: { orderNumber: order.orderNumber },
      });
    });
  };

  const shareLink = newInviteCode
    ? `${window.location.origin}/shopping-circles/join?code=${encodeURIComponent(newInviteCode)}`
    : "";

  return (
    <main className="shopping-circles-page">
      <header className="circles-hero">
        <div className="circles-hero-copy">
          <span className="circles-eyebrow"><Sparkles size={15} /> DailyMrt Shopping Circles</span>
          <h1>Together We Shop, <em>Together We Save.</em></h1>
          <p>Bring your grocery lists together, make decisions as a group and unlock savings on a shared order.</p>
        </div>
        <div className="circles-hero-mark"><UsersRound size={36} /><span>SHOP<br />TOGETHER</span></div>
      </header>

      <nav className="circles-primary-nav" aria-label="Shopping circle navigation">
        <NavLink to="/shopping-circles" end>My circles</NavLink>
        <NavLink to="/shopping-circles/discover">Discover</NavLink>
        <NavLink to="/shopping-circles/orders">Group orders</NavLink>
        <NavLink to="/shopping-circles/savings">Savings</NavLink>
        <Link className="circle-nav-create" to="/shopping-circles/create"><Plus size={16} /> Create circle</Link>
      </nav>

      {error && <div className="circles-alert is-error" role="alert">
        <X size={17} /><span>{error}</span>
        {retryableError && <button type="button" disabled={loading || busy} onClick={retryFailedRequest}>Retry</button>}
      </div>}
      {notice && <div className="circles-alert is-success" role="status"><Check size={17} />{notice}</div>}

      {loading ? (
        <div className="circles-loading" role="status">Loading your shopping circles…</div>
      ) : page === "dashboard" ? (
        <section className="circles-section">
          <div className="circles-section-heading">
            <div><span className="circles-eyebrow">Your community</span><h2>Shopping circles</h2><p>Shared lists, clear contributions, one group checkout.</p></div>
            <Link className="circle-button circle-button-primary" to="/shopping-circles/create"><Plus size={17} /> New circle</Link>
          </div>
          {groups.length ? (
            <div className="circle-grid">{groups.map((circle) => <CircleCard key={circle.id} circle={circle} />)}</div>
          ) : error ? (
            <EmptyState icon={CircleHelp} title="Shopping circles are unavailable">
              Your circles will appear here when the service connection is restored. Use Retry above to check again.
            </EmptyState>
          ) : (
            <EmptyState
              icon={UsersRound}
              title="Start your first shopping circle"
              action={<Link className="circle-button circle-button-primary" to="/shopping-circles/create">Create a circle <ArrowRight size={16} /></Link>}
            >
              Invite family, friends or neighbours and combine grocery needs in one shared cart.
            </EmptyState>
          )}
          <div className="circles-quick-actions">
            <Link to="/shopping-circles/join"><UsersRound size={19} /><span><strong>Have an invite?</strong><small>Join a private circle with its secure link.</small></span><ArrowRight size={17} /></Link>
            <Link to="/shopping-circles/discover"><MapPin size={19} /><span><strong>Find a nearby circle</strong><small>Discover public groups in your delivery area.</small></span><ArrowRight size={17} /></Link>
          </div>
        </section>
      ) : page === "create" ? (
        <section className="circles-form-panel">
          <Link className="circle-back-link" to="/shopping-circles"><ChevronLeft size={16} /> All circles</Link>
          <span className="circles-eyebrow">Build your group</span>
          <h2>Create a shopping circle</h2>
          <p>Choose a circle type and set a shared goal. You can invite people as soon as it is created.</p>
          <form className="circle-form" onSubmit={handleCreateCircle}>
            <label>Circle name<input required minLength="2" maxLength="120" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Sunday family groceries" /></label>
            <label>Circle type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{CIRCLE_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="circle-form-wide">Description<textarea maxLength="500" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What will your circle shop for?" /></label>
            <label>Group shopping target (₹)<input type="number" min="100" step="0.01" value={form.targetAmount} onChange={(event) => setForm({ ...form, targetAmount: event.target.value })} /></label>
            <label className="circle-check-label"><input type="checkbox" checked={form.isPublic} onChange={(event) => setForm({ ...form, isPublic: event.target.checked })} /> Make this circle discoverable by delivery area</label>
            {form.isPublic && <>
              <label>Delivery area PIN code<input required inputMode="numeric" pattern="[0-9]{6}" maxLength="6" value={form.deliveryAreaCode} onChange={(event) => setForm({ ...form, deliveryAreaCode: event.target.value })} /></label>
              <label>Area label (shown publicly)<input maxLength="100" value={form.deliveryAreaLabel} onChange={(event) => setForm({ ...form, deliveryAreaLabel: event.target.value })} placeholder="e.g. Jubilee Hills" /></label>
              <p className="circle-privacy-note">Only the area label is shown to other customers. Members’ addresses and contact details are never displayed.</p>
            </>}
            <button className="circle-button circle-button-primary" disabled={busy} type="submit">{busy ? "Creating…" : "Create circle"} <ArrowRight size={17} /></button>
          </form>
        </section>
      ) : page === "join" ? (
        <section className="circles-form-panel">
          <span className="circles-eyebrow">You’re invited</span>
          <h2>Join a shopping circle</h2>
          <p>Invitation codes are private, expire automatically and can be used only a limited number of times.</p>
          <form className="circle-form circle-form-single" onSubmit={handleJoinByCode}>
            <label>Invitation code<input required minLength="20" maxLength="100" value={invitationCode} onChange={(event) => setInvitationCode(event.target.value)} placeholder="Paste your circle invitation code" /></label>
            <button className="circle-button circle-button-primary" disabled={busy} type="submit">Join circle <ArrowRight size={17} /></button>
          </form>
        </section>
      ) : page === "discover" ? (
        <section className="circles-section">
          <div className="circles-section-heading">
            <div><span className="circles-eyebrow">Local community</span><h2>Discover public circles</h2><p>Public circles are matched using your delivery area—not a home address.</p></div>
          </div>
          <form className="circle-discover-form" onSubmit={handleDiscover}>
            <label htmlFor="circle-area-code">Delivery area PIN code</label>
            <div><MapPin size={18} /><input id="circle-area-code" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" required value={areaCode} onChange={(event) => setAreaCode(event.target.value)} placeholder="6-digit PIN code" /><button className="circle-button circle-button-primary" disabled={busy} type="submit"><Search size={16} /> Find circles</button></div>
          </form>
          {discoveredGroups.length ? <div className="circle-grid">{discoveredGroups.map((circle) => <article className="circle-card circle-discover-card" key={circle.id}>
            <div className="circle-card-icon"><UsersRound size={21} /></div><div className="circle-card-title"><span>{titleCase(circle.type)} · {circle.deliveryArea || "Nearby"}</span><h3>{circle.name}</h3></div>
            <span className="circle-card-members">{circle.memberCount} members</span><CircleProgress compact progress={circle.progress} /><p>{formatPrice(circle.subtotal)} in the shared cart</p>
            <button className="circle-button circle-button-primary" disabled={busy} onClick={() => void runAction(async () => { await joinPublicShoppingGroup(circle.id, areaCode); navigate(`/shopping-circles/${circle.id}`); })}>Join public circle <ArrowRight size={16} /></button>
          </article>)}</div> : error ? <EmptyState icon={MapPin} title="Public circles are unavailable">Your search could not be completed. Use Retry above to try again.</EmptyState> : <EmptyState icon={MapPin} title={hasSearchedArea ? "No public circles found" : "Find circles in your area"} >{hasSearchedArea ? "There are no public circles listed for this delivery area yet." : "Enter your PIN code to see public circles serving the same delivery area."}</EmptyState>}
        </section>
      ) : page === "orders" ? (
        <section className="circles-section">
          <div className="circles-section-heading"><div><span className="circles-eyebrow">Order history</span><h2>Group orders</h2><p>Every order uses the existing DailyMrt order and payment status.</p></div></div>
          {orders.length ? <div className="circle-order-list">{orders.map((order) => <article className="circle-order-card" key={order.id}>
            <div className="circle-order-heading"><div><span>{order.groupName}</span><h3>{order.orderNumber}</h3></div><span className="circle-status">{titleCase(order.status)}</span></div>
            <div className="circle-order-items">{order.items.map((item, index) => <div key={`${item.productName}-${index}`}><span>{item.productName}{item.variantName ? ` · ${item.variantName}` : ""}</span><small>{item.quantity} total · {item.contributions.map((entry) => `${entry.name} ${entry.quantity}`).join(", ")}</small></div>)}</div>
            <div className="circle-order-totals"><span>Subtotal <strong>{formatPrice(order.subtotal)}</strong></span><span>Group discount <strong>−{formatPrice(order.discount)}</strong></span><span>Delivery <strong>{formatPrice(order.deliveryFee)}</strong></span><span>Payment <strong>{titleCase(order.paymentStatus)}</strong></span><span className="circle-order-total">Total <strong>{formatPrice(order.total)}</strong></span></div>
          </article>)}</div> : error ? <EmptyState icon={PackageCheck} title="Group orders are unavailable">Order history will appear when the service connection is restored. Use Retry above to check again.</EmptyState> : <EmptyState icon={PackageCheck} title="No group orders yet">Completed circle checkouts will appear here with item contributions and payment status.</EmptyState>}
        </section>
      ) : page === "savings" ? (
        <section className="circles-section">
          <div className="circles-section-heading"><div><span className="circles-eyebrow">Real order totals</span><h2>Group savings</h2><p>Only delivered orders with confirmed payment are counted.</p></div></div>
          {savings && <>
            <div className="circle-stat-grid">
              <article><span>Total group purchases</span><strong>{formatPrice(savings.totalPurchases)}</strong></article>
              <article><span>Discounts received</span><strong>{formatPrice(savings.totalDiscounts)}</strong></article>
              <article><span>Successful group orders</span><strong>{savings.successfulOrders}</strong></article>
              <article><span>Active circles</span><strong>{savings.activeCircles}</strong></article>
            </div>
            <section className="circle-members-table"><h3>Member contributions</h3>{savings.members.length ? savings.members.map((member) => <div key={member.userId}><span>{member.name}</span><strong>{formatPrice(member.purchases)}</strong><small>Estimated share of discounts: {formatPrice(member.savings)}</small></div>) : <p>Contributions appear after a delivered and paid group order.</p>}</section>
            <section className="circle-members-table"><h3>Successful group order history</h3>{savings.history.length ? savings.history.map((entry) => <div key={entry.id}><span>{entry.groupName} · {entry.orderNumber}</span><strong>{formatPrice(entry.total)}</strong><small>{new Date(entry.placedAt).toLocaleDateString()} · {formatPrice(entry.discount)} discount</small></div>) : <p>There are no delivered and paid group orders yet.</p>}</section>
          </>}
          {!savings && error && <EmptyState icon={BadgePercent} title="Savings are unavailable">Your real order totals will appear when the service connection is restored. Use Retry above to check again.</EmptyState>}
        </section>
      ) : (
        <section className="circles-section">
          {group && <CircleNavigation groupId={group.id} />}
          {loading ? <div className="circles-loading">Loading circle…</div> : !group ? <EmptyState title="Circle unavailable" /> : !group.isMember ? (
            <section className="circle-overview">
              <div className="circle-overview-heading"><span className="circle-card-icon"><UsersRound size={24} /></span><div><span>{titleCase(group.type)} · Public circle</span><h2>{group.name}</h2><p>{group.description || "A public DailyMrt shopping circle."}</p></div></div>
              <p className="circle-area-note"><MapPin size={16} />{group.deliveryArea || "Your delivery area"}</p>
              <label className="circle-join-area">Confirm your delivery area PIN code<input inputMode="numeric" pattern="[0-9]{6}" maxLength="6" value={areaCode} onChange={(event) => setAreaCode(event.target.value)} /></label>
              <button className="circle-button circle-button-primary" disabled={busy} onClick={handleJoinPublic}>Join this circle <ArrowRight size={16} /></button>
            </section>
          ) : page === "overview" ? (
            <section className="circle-overview">
              <div className="circle-overview-heading"><span className="circle-card-icon"><UsersRound size={24} /></span><div><span>{titleCase(group.type)} · {group.memberCount} members</span><h2>{group.name}</h2><p>{group.description || "Shop together and track each member’s contribution."}</p></div></div>
              {group.deliveryArea && <p className="circle-area-note"><MapPin size={16} />{group.deliveryArea}</p>}
              <div className="circle-overview-progress"><div><span>Combined cart</span><strong>{formatPrice(group.cart.subtotal)}</strong></div><CircleProgress progress={cart?.progress} /></div>
              <div className="circle-member-list"><h3>Circle members</h3><div>{group.members.map((member) => <span className="circle-member" key={member.id}><i>{member.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</i>{member.name}{member.role === "OWNER" && <b>Owner</b>}</span>)}</div></div>
              <div className="circle-overview-actions">
                <Link className="circle-button circle-button-primary" to={`/shopping-circles/${group.id}/cart`}><ShoppingBasket size={17} /> Open shared cart</Link>
                <Link className="circle-button circle-button-secondary" to={`/shopping-circles/${group.id}/polls`}><Vote size={17} /> Group polls</Link>
                <Link className="circle-button circle-button-secondary" to={`/shopping-circles/${group.id}/deals`}><BadgePercent size={17} /> Group deals</Link>
              </div>
              {newInviteCode && <div className="circle-invite-result"><div><strong>Invite link ready</strong><small>Secure, expiring invitation</small></div><input readOnly value={shareLink} aria-label="Circle invitation link" /><button className="circle-button circle-button-secondary" onClick={() => void runAction(() => handleCopyInvite(newInviteCode))}><Copy size={16} /> Copy link</button></div>}
              <div className="circle-management">
                {group.isOwner ? <button className="circle-text-button is-danger" disabled={busy} onClick={() => void runAction(async () => { if (window.confirm("Archive this circle? Members will no longer be able to shop in it.")) { await archiveShoppingGroup(group.id); navigate("/shopping-circles"); } })}><Archive size={16} /> Archive circle</button> : <button className="circle-text-button is-danger" disabled={busy} onClick={() => void runAction(async () => { await leaveShoppingGroup(group.id); navigate("/shopping-circles"); })}><X size={16} /> Leave circle</button>}
                {group.isOwner && <button className="circle-button circle-button-secondary" disabled={busy} onClick={handleInvite}><Plus size={16} /> Create invite link</button>}
              </div>
            </section>
          ) : page === "cart" ? (
            <div className="circle-cart-layout">
              <section>
                <div className="circle-page-heading"><div><span className="circles-eyebrow">Shared shopping cart</span><h2>{group.name}</h2><p>Members’ quantities merge into one product line; each contribution stays visible.</p></div><span className="circle-live"><i /> Updates every few seconds</span></div>
                {cart?.items.length ? <div className="circle-cart-list">{cart.items.map((item) => <article className="circle-cart-item" key={item.id}>
                  {item.image ? <img src={item.image} alt="" /> : <span className="circle-product-placeholder"><ShoppingBasket size={20} /></span>}
                  <div className="circle-cart-item-main"><h3>{item.name}</h3>{item.variantName && <small>{item.variantName}</small>}<span>{formatPrice(item.price)} each · {item.combinedQuantity} combined</span>
                    <div className="circle-contributions">{item.contributions.map((contribution) => <div key={contribution.memberId}><span>{contribution.name}{contribution.isMine ? " (you)" : ""} · {contribution.quantity}</span>{contribution.isMine && <span className="circle-quantity-controls"><button disabled={busy} aria-label="Decrease your quantity" onClick={() => void changeContribution(item, contribution, -1)}>−</button><button disabled={busy} aria-label="Increase your quantity" onClick={() => void changeContribution(item, contribution, 1)}>+</button></span>}</div>)}</div>
                  </div>
                  <strong className="circle-line-price">{formatPrice(item.lineTotal)}</strong>
                  {!item.inStock && <span className="circle-stock-warning">Review availability</span>}
                </article>)}</div> : error && !cart ? <EmptyState icon={ShoppingBasket} title="Shared cart is unavailable">Circle items will appear when the service connection is restored. Use Retry above to check again.</EmptyState> : <EmptyState icon={ShoppingBasket} title="Your shared cart is empty">Browse DailyMrt’s live Grocery & Essentials catalogue and add what your circle needs.</EmptyState>}
                <div className="circle-product-heading"><div><span className="circles-eyebrow">Live catalogue</span><h3>Add groceries to this circle</h3></div><label className="circle-category-select">Category<select value={selectedProductCategory} onChange={(event) => setSelectedProductCategory(event.target.value)}><option value="">Grocery & Essentials</option><option value="kitchen">Kitchen</option><option value="grocery-essentials">Grocery & Essentials</option></select></label></div>
                {productsLoading ? <div className="circles-loading">Loading available groceries…</div> : products.length ? <div className="circle-product-grid">{products.map((product) => <article className="circle-product-card" key={product.id}>
                  {product.image ? <img src={product.image} alt="" loading="lazy" /> : <span className="circle-product-placeholder"><ShoppingBasket size={22} /></span>}
                  <div><small>{product.category}</small><h4>{product.name}</h4><strong>{formatPrice(product.price)}</strong>{product.variants?.length > 0 && <select aria-label={`Choose an option for ${product.name}`} value={selectedVariants[product.id] ?? ""} onChange={(event) => setSelectedVariants((current) => ({ ...current, [product.id]: event.target.value }))}><option value="">Choose option</option>{product.variants.filter((variant) => variant.stock > 0).map((variant) => <option key={variant.id} value={variant.id}>{variant.name} · {formatPrice(variant.price)}</option>)}</select>}<button className="circle-button circle-button-secondary" disabled={busy || !product.inStock || (product.variants?.length > 0 && !selectedVariants[product.id])} onClick={() => void handleAddProduct(product)}><Plus size={15} /> Add</button></div>
                </article>)}</div> : <p className="circle-inline-empty">No in-stock products were returned for this live category.</p>}
              </section>
              <aside className="circle-cart-summary">
                <div><span className="circles-eyebrow">Circle total</span><h3>{formatPrice(cart?.subtotal)}</h3></div>
                <CircleProgress progress={cart?.progress} />
                <div className="circle-summary-row"><span>Subtotal</span><strong>{formatPrice(cart?.subtotal)}</strong></div>
                <div className="circle-summary-row is-discount"><span>{cart?.discountPercent || 0}% group discount</span><strong>−{formatPrice(cart?.discount)}</strong></div>
                <div className="circle-summary-row is-total"><span>Estimated total</span><strong>{formatPrice(cart?.total)}</strong></div>
                <p>Delivery charges are verified using the saved address at checkout.</p>
                {group.isOwner ? <Link className="circle-button circle-button-primary circle-full-button" to={`/shopping-circles/${group.id}/checkout`}>Continue to checkout <ArrowRight size={16} /></Link> : <p className="circle-owner-note">The circle owner confirms the shared order.</p>}
              </aside>
            </div>
          ) : page === "polls" ? (
            <section className="circle-polls">
              <div className="circle-page-heading"><div><span className="circles-eyebrow">Group decisions</span><h2>Shopping polls</h2><p>One vote per circle member. Results refresh live.</p></div></div>
              <form className="circle-poll-form" onSubmit={handleCreatePoll}>
                <h3>Create a poll</h3>
                <label>Question<input required minLength="5" maxLength="240" value={pollQuestion} onChange={(event) => setPollQuestion(event.target.value)} placeholder="Which cooking oil should we get?" /></label>
                <label>Options <small>Enter one choice per line (2–8 choices)</small><textarea required rows="4" value={pollOptions} onChange={(event) => setPollOptions(event.target.value)} placeholder={"Sunflower oil\nGroundnut oil\nRice bran oil"} /></label>
                <button className="circle-button circle-button-primary" disabled={busy}>Create poll <Plus size={16} /></button>
              </form>
              {polls.length ? <div className="circle-poll-list">{polls.map((poll) => {
                const totalVotes = poll.options.reduce((total, option) => total + option.votes, 0);
                return <article className="circle-poll-card" key={poll.id}>
                  <div className="circle-poll-heading"><div><span>{poll.creator} · {new Date(poll.createdAt).toLocaleDateString()}</span><h3>{poll.question}</h3></div><span className={`circle-status${poll.status === "OPEN" ? " is-open" : ""}`}>{titleCase(poll.status)}</span></div>
                  {poll.options.map((option) => {
                    const percent = totalVotes ? (option.votes / totalVotes) * 100 : 0;
                    return <button className={`circle-poll-option${poll.myVote === option.id ? " is-selected" : ""}`} disabled={busy || poll.status !== "OPEN" || Boolean(poll.myVote)} key={option.id} onClick={() => handleVote(poll.id, option.id)}>
                      <span>{option.label}<b>{option.votes} {option.votes === 1 ? "vote" : "votes"}</b></span><i><span style={{ width: `${percent}%` }} /></i>
                    </button>;
                  })}
                  <div className="circle-poll-footer"><small>{totalVotes} total votes</small>{poll.isCreator && poll.status === "OPEN" && <button className="circle-text-button" disabled={busy} onClick={() => handleClosePoll(poll.id)}>Close voting</button>}</div>
                </article>;
              })}</div> : error ? <EmptyState icon={Vote} title="Polls are unavailable">Circle polls will appear when the service connection is restored. Use Retry above to check again.</EmptyState> : <EmptyState icon={Vote} title="No polls yet">Ask the circle to vote on brands, pack sizes or grocery choices.</EmptyState>}
            </section>
          ) : page === "deals" ? (
            <section className="circle-deals">
              <div className="circle-page-heading"><div><span className="circles-eyebrow">Unlock together</span><h2>Circle deals & suggestions</h2><p>Discount progress comes from current catalogue prices; suggestions use delivered group-member orders.</p></div></div>
              {cart && <div className="circle-deals-progress"><div><BadgePercent size={21} /><span><strong>{cart.progress.hasTiers ? `${cart.discountPercent}% discount unlocked` : "Group discounts are temporarily unavailable"}</strong><small>{!cart.progress.hasTiers ? "Please check back later." : cart.progress.amountToNext > 0 ? `${formatPrice(cart.progress.amountToNext)} to the next tier` : "Your circle has unlocked the top available tier."}</small></span><strong>{formatPrice(cart.discount)} saved in the current cart</strong></div><CircleProgress progress={cart.progress} /><div className="circle-tier-list">{cart.progress.tiers.map((tier) => <span key={tier.amount} className={cart.subtotal >= tier.amount ? "is-unlocked" : ""}>{formatPrice(tier.amount)} · {tier.discountPercent}%</span>)}</div></div>}
              {recommendations.length ? <div className="circle-recommendations"><h3><Sparkles size={18} /> Purchased by your circle</h3><div className="circle-product-grid">{recommendations.map((product) => <article className="circle-product-card" key={product.id}>{product.image ? <img src={product.image} alt="" loading="lazy" /> : <span className="circle-product-placeholder"><ShoppingBasket size={22} /></span>}<div><small>Purchased {product.previousCirclePurchases} times by circle members</small><h4>{product.name}</h4><strong>{formatPrice(product.price)}</strong>{product.variants?.length > 0 && <select aria-label={`Choose an option for ${product.name}`} value={selectedVariants[product.id] ?? ""} onChange={(event) => setSelectedVariants((current) => ({ ...current, [product.id]: event.target.value }))}><option value="">Choose option</option>{product.variants.filter((variant) => variant.stock > 0).map((variant) => <option key={variant.id} value={variant.id}>{variant.name} · {formatPrice(variant.price)}</option>)}</select>}{product.helpsReachNextDiscount && <span className="circle-recommendation-note">Could help reach your next discount</span>}<button className="circle-button circle-button-secondary" disabled={busy || (product.variants?.length > 0 && !selectedVariants[product.id])} onClick={() => void handleAddProduct(product)}><Plus size={15} /> Add to circle</button></div></article>)}</div></div> : error ? <EmptyState icon={Sparkles} title="Recommendations are unavailable">Circle recommendations will appear when the service connection is restored. Use Retry above to check again.</EmptyState> : <EmptyState icon={Sparkles} title="Recommendations need order history">{recommendations.message || "Relevant suggestions appear after circle members have completed paid orders."}</EmptyState>}
            </section>
          ) : page === "checkout" ? (
            <section className="circle-checkout">
              <div className="circle-page-heading"><div><span className="circles-eyebrow">Owner checkout</span><h2>Review circle order</h2><p>Prices, availability, discount and delivery are recalculated by DailyMrt before order creation.</p></div></div>
              {!group.isOwner ? <EmptyState icon={PackageCheck} title="Owner confirmation required">Only the circle owner can confirm this shared checkout.</EmptyState> : (
                <form onSubmit={handleCheckout} className="circle-checkout-grid">
                  <section className="circle-checkout-items"><h3>Combined products</h3>{cart?.items.map((item) => <div key={item.id}><span>{item.name} · {item.combinedQuantity} total</span><strong>{formatPrice(item.lineTotal)}</strong><small>{item.contributions.map((entry) => `${entry.name}: ${entry.quantity}`).join(" · ")}</small></div>)}
                    <label>Delivery address<select required value={selectedAddressId} onChange={(event) => setSelectedAddressId(event.target.value)}><option value="">Choose a saved address</option>{addresses.map((address) => <option key={address.id} value={address.id}>{address.label || "Address"} · {address.house}, {address.street}, {address.city} {address.pinCode}{address.isDefault ? " (Default)" : ""}</option>)}</select></label>
                    {!addresses.length && <p className="circle-inline-empty">Add a saved address to your DailyMrt account before checkout.</p>}
                    <div className="circle-payment-note"><PackageCheck size={18} /><span><strong>Cash on delivery</strong><small>Payment remains pending until the existing order flow confirms collection. No payment is marked successful here.</small></span></div>
                  </section>
                  <aside className="circle-checkout-summary"><h3>Order total</h3><div><span>Subtotal</span><strong>{formatPrice(quote?.subtotal ?? cart?.subtotal)}</strong></div><div><span>Group discount</span><strong>−{formatPrice(quote?.discount ?? cart?.discount)}</strong></div><div><span>Delivery</span><strong>{quote ? formatPrice(quote.deliveryFee) : "Select address"}</strong></div><div className="circle-order-total"><span>Payable total</span><strong>{quote ? formatPrice(quote.total) : "—"}</strong></div><button className="circle-button circle-button-primary circle-full-button" disabled={busy || !quote || !cart?.items.length || !addresses.length}>{busy ? "Placing order…" : "Confirm group order"} <ArrowRight size={16} /></button></aside>
                </form>
              )}
            </section>
          ) : (
            <EmptyState icon={CircleHelp} title="Page not found" action={<Link to={`/shopping-circles/${group.id}`}>Return to circle</Link>} />
          )}
        </section>
      )}
    </main>
  );
}
