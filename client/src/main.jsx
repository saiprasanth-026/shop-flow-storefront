import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import './checkout.css';

const API = import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';

function App() {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState(new Set());
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [sectionToShow, setSectionToShow] = useState('');
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState('');
  const [loginOpen, setLoginOpen] = useState(false);
  const [signup, setSignup] = useState(false);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('shopflow-user') || 'null'));
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');

  useEffect(() => {
    fetch(`${API}/products`).then((response) => response.json()).then(setProducts).catch(() => setProducts([]));
  }, []);

  useEffect(() => {
    document.body.classList.toggle('dark-mode', dark);
  }, [dark]);

  useEffect(() => {
    if (!checkoutOpen && sectionToShow) {
      document.getElementById(sectionToShow)?.scrollIntoView({ behavior: 'smooth' });
      setSectionToShow('');
    }
  }, [checkoutOpen, sectionToShow]);

  function notify(message) {
    setToast(message);
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => setToast(''), 1400);
  }

  let visible = products.filter((product) =>
    (category === 'All' || product.category === category) &&
    (!search || `${product.name} ${product.category}`.toLowerCase().includes(search.toLowerCase()))
  );
  if (sort === 'low-high') visible = [...visible].sort((a, b) => a.price - b.price);
  if (sort === 'high-low') visible = [...visible].sort((a, b) => b.price - a.price);
  if (sort === 'rating') visible = [...visible].sort((a, b) => b.rating - a.rating);

  const subtotal = cart.reduce((sum, item) => sum + item.price, 0);
  const shipping = shippingMethod === 'express' ? 12 : subtotal >= 75 ? 0 : 6.95;
  const total = subtotal + shipping;

  function startCheckout() {
    if (!cart.length) return notify('Your cart is empty');
    setCartOpen(false);
    setCheckoutOpen(true);
    setOrderComplete(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function placeOrder(event) {
    event.preventDefault();
    setCart([]);
    setOrderComplete(true);
  }

  function navigateToSection(event, section) {
    if (!checkoutOpen) return;
    event.preventDefault();
    setSectionToShow(section);
    setCheckoutOpen(false);
    setOrderComplete(false);
  }

  async function submitAuth(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form);
    setAuthError('');
    setAuthMessage('');
    try {
      const response = await fetch(`${API}/auth/${signup ? 'signup' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      if (signup) {
        setSignup(false);
        setAuthMessage('Account created. Please sign in with your new email and password.');
        return;
      }
      localStorage.setItem('shopflow-token', data.token);
      localStorage.setItem('shopflow-user', JSON.stringify(data.user));
      setUser(data.user);
      setLoginOpen(false);
      notify(`Welcome, ${data.user.name.split(' ')[0]}!`);
    } catch (error) {
      setAuthError(error.message);
    }
  }

  function logout() {
    localStorage.removeItem('shopflow-token');
    localStorage.removeItem('shopflow-user');
    setUser(null);
  }

  return (
    <>
      <div className="promo-bar">Free shipping on orders over $75 • New season arrivals now live</div>
      <header className="site-header">
        <div className="container topbar">
          <button className="menu-button" aria-label="Open menu">☰</button>
          <a className="brand" href="#home" onClick={(event) => navigateToSection(event, 'home')}>SHOPFLOW</a>
          <nav className="main-nav">
            <a href="#home" onClick={(event) => navigateToSection(event, 'home')}>Home</a>
            <a href="#shop" onClick={(event) => navigateToSection(event, 'shop')}>Shop</a>
            <a href="#deals" onClick={(event) => navigateToSection(event, 'deals')}>Deals</a>
            <a href="#reviews" onClick={(event) => navigateToSection(event, 'reviews')}>Reviews</a>
          </nav>
          <div className="header-tools">
            <button className="theme-toggle" type="button" onClick={() => setDark(!dark)}>{dark ? '☀️' : '🌙'}</button>
            {user ? (
              <div className="auth-actions"><span className="user-pill">Hi, {user.name.split(' ')[0]}</span><button className="logout-link" onClick={logout}>Logout</button></div>
            ) : (
              <button className="login-link" onClick={() => setLoginOpen(true)}>Login</button>
            )}
            <button className="icon-button" type="button" aria-label="Wishlist">♡ <span>{wishlist.size}</span></button>
            <button className="cart-button" type="button" onClick={() => setCartOpen(true)}>🛒 <span>{cart.length}</span></button>
          </div>
        </div>
      </header>

      {checkoutOpen ? (
        <main className="checkout-page">
          {orderComplete ? (
            <section className="order-success">
              <span className="success-icon" aria-hidden="true">✓</span>
              <p className="eyebrow">Order confirmed</p>
              <h1>Thanks for your order!</h1>
              <p>Your demo order is complete. No payment was taken.</p>
              <button className="primary-btn" type="button" onClick={() => {
                setCheckoutOpen(false);
                setOrderComplete(false);
              }}>Continue shopping</button>
            </section>
          ) : (
            <div className="checkout-container">
              <div className="checkout-heading">
                <button className="back-link" type="button" onClick={() => setCheckoutOpen(false)}>← Back to shopping</button>
                <div>
                  <p className="eyebrow">Almost yours</p>
                  <h1>Checkout</h1>
                  <p className="checkout-note">A simple, secure way to finish your order.</p>
                </div>
              </div>

              <form className="checkout-layout" onSubmit={placeOrder}>
                <div className="checkout-details">
                  <section className="checkout-card">
                    <div className="checkout-section-title"><span>1</span><div><h2>Contact information</h2><p>Where can we send your order updates?</p></div></div>
                    <div className="checkout-fields">
                      <label className="full-field">Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label>
                      <label>First name<input name="firstName" autoComplete="given-name" required /></label>
                      <label>Last name<input name="lastName" autoComplete="family-name" required /></label>
                      <label className="full-field">Phone number<input name="phone" type="tel" placeholder="(555) 000-0000" autoComplete="tel" required /></label>
                    </div>
                  </section>

                  <section className="checkout-card">
                    <div className="checkout-section-title"><span>2</span><div><h2>Delivery address</h2><p>Enter the address where you would like your order delivered.</p></div></div>
                    <div className="checkout-fields">
                      <label className="full-field">Street address<input name="address" autoComplete="street-address" required /></label>
                      <label className="full-field">Apartment, suite, etc. <span className="optional-label">Optional</span><input name="apartment" autoComplete="address-line2" /></label>
                      <label>City<input name="city" autoComplete="address-level2" required /></label>
                      <label>State / region<input name="region" autoComplete="address-level1" required /></label>
                      <label>ZIP / postal code<input name="postalCode" autoComplete="postal-code" required /></label>
                      <label>Country<select name="country" defaultValue="US"><option value="US">United States</option><option value="CA">Canada</option><option value="GB">United Kingdom</option></select></label>
                    </div>
                  </section>

                  <section className="checkout-card">
                    <div className="checkout-section-title"><span>3</span><div><h2>Delivery method</h2><p>Choose the speed that works for you.</p></div></div>
                    <div className="delivery-options">
                      <label className={`delivery-option ${shippingMethod === 'standard' ? 'selected' : ''}`}>
                        <input type="radio" name="shipping" value="standard" checked={shippingMethod === 'standard'} onChange={() => setShippingMethod('standard')} />
                        <span><strong>Standard delivery</strong><small>Usually arrives in 3–5 business days</small></span>
                        <b>{subtotal >= 75 ? 'Free' : '$6.95'}</b>
                      </label>
                      <label className={`delivery-option ${shippingMethod === 'express' ? 'selected' : ''}`}>
                        <input type="radio" name="shipping" value="express" checked={shippingMethod === 'express'} onChange={() => setShippingMethod('express')} />
                        <span><strong>Express delivery</strong><small>Usually arrives in 1–2 business days</small></span>
                        <b>$12.00</b>
                      </label>
                    </div>
                  </section>

                  <section className="checkout-card">
                    <div className="checkout-section-title"><span>4</span><div><h2>Payment</h2><p>This demo does not collect or process payment details.</p></div></div>
                    <div className="payment-choice"><span>Demo checkout</span><strong>Pay later</strong></div>
                  </section>

                  <p className="demo-disclaimer">Demo store: placing this order only shows a confirmation. It does not create a real order or charge you.</p>
                  <button className="place-order-btn" type="submit">Place demo order · ${total.toFixed(2)}</button>
                </div>

                <aside className="order-summary">
                  <h2>Order summary <span>{cart.length} {cart.length === 1 ? 'item' : 'items'}</span></h2>
                  <div className="summary-products">
                    {cart.map((item, index) => (
                      <div className="summary-product" key={`${item.id}-${index}`}>
                        <img src={item.image} alt={item.name} />
                        <div><strong>{item.name}</strong><small>{item.category}</small></div>
                        <b>${item.price.toFixed(2)}</b>
                      </div>
                    ))}
                  </div>
                  <div className="summary-calculation"><div><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div><div><span>Shipping</span><span>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span></div><div className="order-total"><strong>Total</strong><strong>${total.toFixed(2)}</strong></div></div>
                  <p className="summary-footnote">Taxes are not included in this demo.</p>
                  <button className="text-button edit-cart" type="button" onClick={() => {
                    setCheckoutOpen(false);
                    setCartOpen(true);
                  }}>Edit cart</button>
                </aside>
              </form>
            </div>
          )}
        </main>
      ) : (
      <main id="home">
        <section className="hero container">
          <div className="hero-copy">
            <p className="eyebrow">Smart living, easier shopping</p>
            <h1>Everyday essentials, styled beautifully.</h1>
            <p className="hero-text">Discover premium home goods, fashion picks, and everyday upgrades designed for modern life.</p>
            <div className="hero-actions"><a href="#shop" className="primary-btn">Shop now</a><button className="secondary-btn" type="button">View lookbook</button></div>
            <div className="hero-metrics"><div><strong>12k+</strong><span>happy shoppers</span></div><div><strong>4.9/5</strong><span>average rating</span></div><div><strong>48h</strong><span>fast delivery</span></div></div>
          </div>
          <div className="hero-visual">
            <div className="feature-card feature-card-large"><span className="badge">New drop</span><h3>Soft Glow Lamp</h3><p>Minimal lighting for warm evenings</p><strong>$49</strong></div>
            <div className="small-box small-box-top">Eco Pick</div><div className="small-box small-box-bottom">Limited stock</div>
          </div>
        </section>

        <section className="features container">
          {[
            ['🚚', 'Fast shipping', 'Delivered in 2-4 days'],
            ['🛡️', 'Secure checkout', 'Protected payment flows'],
            ['↩️', 'Easy returns', '30-day hassle-free returns'],
          ].map(([icon, title, text]) => <div className="feature-box" key={title}><span>{icon}</span><div><h4>{title}</h4><p>{text}</p></div></div>)}
        </section>

        <section className="shop-section container" id="shop">
          <div className="section-head">
            <div><p className="eyebrow">Curated collection</p><h2>Shop the collection</h2></div>
            <div className="toolbar">
              <div className="search-wrap"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" /></div>
              <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products"><option value="featured">Featured</option><option value="low-high">Price: low to high</option><option value="high-low">Price: high to low</option><option value="rating">Top rated</option></select>
            </div>
          </div>
          <div className="category-row">
            {['All', 'Fashion', 'Home', 'Accessories', 'Wellness'].map((item) => <button key={item} className={`category-btn ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <div className="product-grid">
            {visible.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <img src={product.image} alt={product.name} /><span className="product-badge">{product.badge}</span>
                  <button className={`wishlist-btn ${wishlist.has(product.id) ? 'active' : ''}`} onClick={() => {
                    const next = new Set(wishlist);
                    next.has(product.id) ? (next.delete(product.id), notify('Removed from wishlist')) : (next.add(product.id), notify('Added to wishlist'));
                    setWishlist(next);
                  }}>{wishlist.has(product.id) ? '♥' : '♡'}</button>
                </div>
                <div className="product-info">
                  <div className="product-topline"><h3>{product.name}</h3><span className="rating">★ {product.rating}</span></div>
                  <p className="product-category">{product.category}</p>
                  <div className="product-row"><span className="product-price">${product.price}</span><button className="product-action" onClick={() => { setCart([...cart, product]); notify(`${product.name} added to cart`); }}>Add to cart</button></div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="highlight container" id="deals">
          <div className="highlight-copy"><p className="eyebrow">This week only</p><h2>Save up to 40% on statement essentials.</h2><p>Refresh your home, style, and daily routine with pieces chosen for comfort, beauty, and functionality.</p><a href="#shop" className="primary-btn">Explore deals</a></div>
          <div className="highlight-card"><div className="mini-card"><span className="mini-label">Bundle offer</span><h3>Home + Style Pack</h3><strong>$89</strong></div></div>
        </section>

        <section className="reviews container" id="reviews">
          <div className="section-head minimal"><div><p className="eyebrow">Customer love</p><h2>What shoppers say</h2></div></div>
          <div className="review-grid">
            {[['Layla M.', 'The quality is excellent and the shopping experience feels very easy and polished.'], ['James T.', 'I was able to find exactly what I wanted quickly. The cart and checkout flow is super smooth.'], ['Sofia P.', 'Beautiful product selection and thoughtful details. It feels like a premium boutique.']].map(([name, text]) => <article className="review-card" key={name}><div className="stars">★★★★★</div><p>“{text}”</p><strong>{name}</strong></article>)}
          </div>
        </section>
      </main>
      )}

      <aside className={`cart-panel ${cartOpen ? 'open' : ''}`}>
        <div className="cart-header"><h3>Your cart</h3><button onClick={() => setCartOpen(false)}>✕</button></div>
        <div className="cart-items">
          {!cart.length && <p className="empty-state">Your cart is empty.</p>}
          {cart.map((item, index) => <div className="cart-item" key={`${item.id}-${index}`}><img src={item.image} alt={item.name} /><div><h4>{item.name}</h4><p>{item.category}</p><strong>${item.price}</strong></div><button onClick={() => setCart(cart.filter((_, itemIndex) => itemIndex !== index))}>Remove</button></div>)}
        </div>
        <div className="cart-summary"><div className="summary-row"><span>Subtotal</span><strong>${subtotal.toFixed(2)}</strong></div><button className="checkout-btn" onClick={startCheckout}>Checkout</button></div>
      </aside>

      {loginOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setLoginOpen(false)}>
          <section className="login-card">
            <button className="modal-close" onClick={() => setLoginOpen(false)}>✕</button>
            <h1>{signup ? 'Create account' : 'Sign in'}</h1>
            <p className="login-subtitle">{signup ? 'Create your account to save items and checkout faster.' : 'Enter your details to continue shopping.'}</p>
            {authError && <p className="error-message">{authError}</p>}
            {authMessage && <p className="success-message">{authMessage}</p>}
            <form className="login-form" key={signup ? 'signup' : 'login'} onSubmit={submitAuth}>
              {signup && <div className="input-group"><label htmlFor="name">Full name</label><input id="name" name="name" placeholder="Your full name" required /></div>}
              <div className="input-group"><label htmlFor="email">Email</label><input id="email" name="email" type="email" placeholder="you@example.com" required /></div>
              <div className="input-group"><label htmlFor="password">Password</label><input id="password" name="password" type="password" placeholder="Enter your password" required /></div>
              <button className="login-btn">{signup ? 'Create account' : 'Sign in'}</button>
            </form>
            <p className="signup-text">{signup ? 'Already have an account?' : 'Don’t have an account?'} <button className="text-button" onClick={() => { setSignup((currentSignup) => !currentSignup); setAuthError(''); setAuthMessage(''); }}>{signup ? 'Sign in' : 'Create one'}</button></p>
          </section>
        </div>
      )}

      <div className={`toast ${toast ? 'show' : ''}`}>{toast}</div>

      {!checkoutOpen && <footer className="site-footer">
        <div className="container footer-inner"><div><div className="brand">SHOPFLOW</div><p>Modern essentials for everyday living.</p></div><div className="footer-links"><a href="#shop">Shop</a><a href="#deals">Offers</a><a href="#reviews">Reviews</a></div>
          <form className="newsletter" onSubmit={async (event) => { event.preventDefault(); const email = new FormData(event.currentTarget).get('email'); const response = await fetch(`${API}/newsletter`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }); const data = await response.json(); notify(data.message); event.currentTarget.reset(); }}><label>Newsletter</label><div className="newsletter-row"><input name="email" type="email" placeholder="Your email" required /><button>Join</button></div></form>
        </div>
      </footer>}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
