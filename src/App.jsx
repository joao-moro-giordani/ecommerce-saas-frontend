import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getProduct, getProducts } from './services/productService.js';

const CURRENCY = import.meta.env.VITE_STORE_CURRENCY || 'BRL';
const CART_STORAGE_KEY = 'demo-store-cart';

function Icon({ name, size = 18 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'search') return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
  if (name === 'bag') return <svg {...common}><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>;
  if (name === 'arrow') return <svg {...common}><path d="M5 12h14M13 5l7 7-7 7" /></svg>;
  if (name === 'close') return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  if (name === 'plus') return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
  if (name === 'minus') return <svg {...common}><path d="M5 12h14" /></svg>;
  if (name === 'trash') return <svg {...common}><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></svg>;
  return null;
}

function formatPrice(value, currency = CURRENCY) {
  if (value === null || value === undefined || value === '') return 'Preço indisponível';
  try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(Number(value)); }
  catch { return `${value} ${currency}`; }
}

function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

function imageFor(variant) {
  const images = variant?.images || [];
  return images.find((image) => image.is_primary) || images[0] || null;
}

function VariantOptions({ variants, value, onChange, productName }) {
  if (!variants.length) return <span className="variant-single">Indisponível</span>;
  if (variants.length === 1) return <span className="variant-single">{variants[0].name || 'Opção única'}</span>;
  return (
    <label className="variant-label">
      <span>Opção</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={`Escolha uma opção para ${productName}`}>
        {variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.name || Object.values(variant.attributes || {}).join(' · ') || `Opção ${variant.id}`}</option>)}
      </select>
    </label>
  );
}

function ProductCard({ product, index, onOpen, onAdd }) {
  const variants = product.variants || [];
  const [variantId, setVariantId] = useState(variants[0]?.id ?? '');
  const variant = variants.find((item) => String(item.id) === String(variantId)) || variants[0];
  const image = imageFor(variant);

  useEffect(() => {
    if (!variants.some((item) => String(item.id) === String(variantId))) setVariantId(variants[0]?.id ?? '');
  }, [variants, variantId]);

  return (
    <article className="product-card">
      <button className={`product-art art-${index % 5}${image?.url ? ' has-image' : ''}`} type="button" onClick={() => onOpen(product)} aria-label={`Ver detalhes de ${product.name}`}>
        {image?.url ? <img className="product-image" src={image.url} alt={image.alt_text || product.name} loading="lazy" /> : <span className="art-placeholder">D.</span>}
        <span className="art-index">{String(index + 1).padStart(2, '0')}</span>
        <span className="art-shop-label">VER PRODUTO <Icon name="arrow" size={14} /></span>
      </button>
      <div className="product-details">
        <div className="product-meta"><span>{product.category?.name || 'Coleção'}</span><span>#{product.id}</span></div>
        <button className="product-title-button" type="button" onClick={() => onOpen(product)}><h3>{product.name}</h3></button>
        {product.description && <p className="product-description">{product.description}</p>}
        <div className="product-purchase">
          <div className="variant-select-wrap"><VariantOptions variants={variants} value={variant?.id ?? ''} onChange={setVariantId} productName={product.name} /></div>
          <strong className="product-price">{formatPrice(variant?.price, product.currency)}</strong>
        </div>
        <button className="add-button" type="button" disabled={!variant} onClick={() => onAdd(product, variant)}><span>Adicionar à sacola</span><Icon name="plus" size={16} /></button>
      </div>
    </article>
  );
}

function ProductDialog({ product, onClose, onAdd }) {
  const [selectedId, setSelectedId] = useState(product.variants?.[0]?.id ?? '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [details, setDetails] = useState(product);
  const current = details.variants?.find((variant) => String(variant.id) === String(selectedId)) || details.variants?.[0];
  const image = imageFor(current);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getProduct(product.id)
      .then((result) => {
        if (active) {
          setDetails(result);
          setSelectedId(result.variants?.[0]?.id ?? '');
        }
      })
      .catch((reason) => { if (active) setError(reason.message || 'Não foi possível carregar os detalhes.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [product.id]);

  useEffect(() => {
    const onKeyDown = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="product-dialog" role="dialog" aria-modal="true" aria-labelledby="product-dialog-title">
        <button className="icon-button dialog-close" type="button" onClick={onClose} aria-label="Fechar detalhes"><Icon name="close" /></button>
        <div className="dialog-image">
          {image?.url ? <img src={image.url} alt={image.alt_text || details.name} /> : <span className="art-placeholder">D.</span>}
        </div>
        <div className="dialog-content">
          <span className="eyebrow">{details.category?.name || 'PRODUTO'} · #{details.id}</span>
          <h2 id="product-dialog-title">{details.name}</h2>
          <p>{details.description || 'Conheça os detalhes deste produto.'}</p>
          {loading && <span className="dialog-state">Carregando informações…</span>}
          {error && <span className="dialog-error">{error}</span>}
          {current && <>
            <div className="dialog-attributes">
              {Object.entries(current.attributes || {}).map(([key, value]) => <span key={key}><small>{key}</small><strong>{String(value)}</strong></span>)}
            </div>
            <VariantOptions variants={details.variants || []} value={current.id} onChange={setSelectedId} productName={details.name} />
            <div className="dialog-price">{formatPrice(current.price, details.currency)}</div>
            {(current.images || []).length > 0 && <div className="dialog-thumbnails" aria-label="Imagens do produto">{current.images.map((item, index) => <img key={`${item.url}-${index}`} src={item.url} alt={item.alt_text || `${details.name}, imagem ${index + 1}`} />)}</div>}
          </>}
          <button className="add-button" type="button" disabled={!current} onClick={() => { onAdd(details, current); onClose(); }}>Adicionar à sacola <Icon name="plus" size={16} /></button>
        </div>
      </section>
    </div>
  );
}

function CartDrawer({ items, onClose, onChangeQuantity, onRemove }) {
  const totals = items.reduce((sumByCurrency, item) => {
    sumByCurrency[item.currency] = (sumByCurrency[item.currency] || 0) + Number(item.price) * item.quantity;
    return sumByCurrency;
  }, {});

  useEffect(() => {
    const onKeyDown = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="drawer-head">
          <div><span className="eyebrow">SUA SELEÇÃO</span><h2 id="cart-title">Sacola <span>({items.reduce((count, item) => count + item.quantity, 0)})</span></h2></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar sacola"><Icon name="close" /></button>
        </div>
        {items.length === 0 ? (
          <div className="cart-empty"><span className="empty-mark">D.</span><p>Sua sacola está vazia.</p><span>Adicione produtos para montar sua seleção.</span><button className="button-light" type="button" onClick={onClose}>Voltar à coleção <Icon name="arrow" size={16} /></button></div>
        ) : (
          <>
            <ul className="cart-items">
              {items.map((item) => (
                <li className="cart-item" key={item.variantId}>
                  <div className="cart-item-art">{item.image ? <img src={item.image} alt="" /> : <span>D.</span>}</div>
                  <div className="cart-item-info">
                    <strong>{item.name}</strong><span>{item.variantName}</span><span>{formatPrice(item.price, item.currency)}</span>
                    <div className="quantity-control">
                      <button type="button" onClick={() => onChangeQuantity(item.variantId, -1)} aria-label={`Diminuir quantidade de ${item.name}`}><Icon name="minus" size={14} /></button>
                      <span>{item.quantity}</span>
                      <button type="button" onClick={() => onChangeQuantity(item.variantId, 1)} aria-label={`Aumentar quantidade de ${item.name}`}><Icon name="plus" size={14} /></button>
                    </div>
                  </div>
                  <button className="remove-item" type="button" onClick={() => onRemove(item.variantId)} aria-label={`Remover ${item.name} da sacola`}><Icon name="trash" size={16} /></button>
                </li>
              ))}
            </ul>
            <div className="cart-summary">
              {Object.entries(totals).map(([currency, total]) => <p key={currency}><span>Total · {currency}</span><strong>{formatPrice(total, currency)}</strong></p>)}
              <button className="button-light cart-continue" type="button" onClick={onClose}>Continuar explorando <Icon name="arrow" size={16} /></button>
              <span className="cart-note">A sacola fica salva neste navegador. O checkout ainda não está disponível.</span>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function App() {
  const searchInputRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tudo');
  const [sort, setSort] = useState('featured');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter((item) => item?.variantId != null && Number(item.quantity) > 0).map((item) => ({ ...item, quantity: Number(item.quantity) })) : [];
    } catch {
      return [];
    }
  });
  const [notice, setNotice] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setProducts(await getProducts()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível carregar a coleção.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  useEffect(() => {
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)); } catch { /* storage may be unavailable */ }
  }, [cart]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(''), 2600);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const addToCart = (product, variant) => {
    if (!variant) return;
    const image = imageFor(variant);
    const variantName = variant.name || Object.entries(variant.attributes || {}).map(([key, value]) => `${key}: ${value}`).join(' · ') || 'Opção única';
    setCart((current) => {
      const existing = current.find((item) => String(item.variantId) === String(variant.id));
      if (existing) return current.map((item) => String(item.variantId) === String(variant.id) ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { variantId: variant.id, name: product.name, variantName, price: variant.price, currency: product.currency || CURRENCY, image: image?.url || '', quantity: 1 }];
    });
    setNotice(`${product.name} adicionado à sacola`);
  };

  const changeQuantity = (variantId, amount) => {
    setCart((current) => current
      .map((item) => String(item.variantId) === String(variantId) ? { ...item, quantity: item.quantity + amount } : item)
      .filter((item) => item.quantity > 0));
  };
  const removeFromCart = (variantId) => setCart((current) => current.filter((item) => String(item.variantId) !== String(variantId)));
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if (event.key === 'Escape' && document.activeElement === searchInputRef.current && search) {
        setSearch('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [search]);

  const categories = useMemo(() => ['Tudo', ...new Set(products.map((product) => product.category?.name).filter(Boolean))], [products]);
  const visibleProducts = useMemo(() => {
    const query = normalizeSearchText(search.trim());
    const filtered = products.filter((product) => {
      const matchesCategory = category === 'Tudo' || product.category?.name === category;
      if (!matchesCategory) return false;
      if (!query) return true;

      const variantText = (product.variants || []).flatMap((variant) => [
        variant.name,
        ...Object.entries(variant.attributes || {}).flat(),
      ]);
      const searchableText = normalizeSearchText([
        product.name,
        product.description,
        product.category?.name,
        ...variantText,
      ].filter(Boolean).join(' '));
      return searchableText.includes(query);
    });

    const lowestPrice = (product) => {
      const prices = (product.variants || []).map((variant) => Number(variant.price)).filter(Number.isFinite);
      return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
    };
    const highestPrice = (product) => {
      const prices = (product.variants || []).map((variant) => Number(variant.price)).filter(Number.isFinite);
      return prices.length ? Math.max(...prices) : Number.NEGATIVE_INFINITY;
    };
    if (sort === 'price-asc') return filtered.sort((a, b) => lowestPrice(a) - lowestPrice(b));
    if (sort === 'price-desc') return filtered.sort((a, b) => highestPrice(b) - highestPrice(a));
    return filtered;
  }, [products, search, category, sort]);

  return <div className="storefront">
    <div className="announcement"><span className="announcement-dot" /> DEMO STORE <span className="announcement-right">PRODUTOS DA LOJA</span></div>
    <header className="site-header">
      <a className="wordmark" href="#inicio" aria-label="Demo Store, início"><span className="wordmark-symbol">D</span><span className="wordmark-copy"><strong>DEMO STORE</strong><small>CURATED / EVERYDAY</small></span></a>
      <nav className="main-nav" aria-label="Navegação principal"><a href="#colecao">Coleção</a><a href="#manifesto">Sobre</a></nav>
      <div className="header-actions">
        <label className="search-box"><Icon name="search" size={17} /><input ref={searchInputRef} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar produto" aria-label="Buscar produtos" /><kbd>⌘ K</kbd></label>
        <button className="bag-button" type="button" onClick={() => setCartOpen(true)} aria-label={`Abrir sacola com ${cartCount} itens`}><Icon name="bag" size={19} /><span>Sacola</span><b>{String(cartCount).padStart(2, '0')}</b></button>
      </div>
    </header>
    <main>
      <section className="hero" id="inicio"><div className="hero-content"><p className="hero-kicker"><span /> DEMO STORE / CATÁLOGO</p><h1>Escolhas para<br />o seu <em>dia.</em></h1><p className="hero-description">Explore produtos, confira as opções e encontre o que combina com você.</p><a className="hero-cta" href="#colecao">Ver produtos <span><Icon name="arrow" size={17} /></span></a><div className="hero-footnote"><span>{String(products.length).padStart(2, '0')}</span><i /> PRODUTOS ATIVOS</div></div><div className="hero-art" aria-hidden="true"><div className="hero-grid" /><div className="hero-disc"><span>V</span></div><div className="hero-sweep hero-sweep-a" /><div className="hero-sweep hero-sweep-b" /><div className="hero-orbit-label">DEMO STORE · CATÁLOGO ·</div><div className="hero-art-caption"><span>LOJA</span><span>PRODUTOS E VARIAÇÕES</span></div></div><div className="hero-side-note">PRODUTOS PARA O DIA A DIA <span>—</span> DEMO STORE</div></section>
      <section className="manifesto" id="manifesto"><span className="eyebrow">SOBRE A LOJA</span><p>Uma seleção simples para encontrar <em>o produto certo.</em></p><span className="manifesto-index">D / 001</span></section>
      <section className="collection-section" id="colecao">
        <div className="section-heading"><div><span className="eyebrow">CATÁLOGO DA LOJA</span><h2>Produtos<br /><em>disponíveis.</em></h2></div><p>Veja detalhes, opções e imagens<br />carregados diretamente da API.</p></div>
        <div className="collection-controls">
          <div className="category-list" role="group" aria-label="Filtrar produtos por categoria">
            {categories.map((item) => <button key={item} className={category === item ? 'category-chip active' : 'category-chip'} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <label className="sort-control"><span>Ordenar</span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Ordenar produtos"><option value="featured">Padrão</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option></select></label>
        </div>
        <div className="collection-status"><span>{loading ? 'CARREGANDO' : `${String(visibleProducts.length).padStart(2, '0')} DE ${String(products.length).padStart(2, '0')} PRODUTOS`}</span><span className="status-line" /><span>LOJA ONLINE</span></div>
        {loading && <div className="catalog-message">Carregando os produtos<span className="loading-pulse">···</span></div>}
        {!loading && error && <div className="catalog-message error-message"><strong>Não foi possível carregar o catálogo.</strong><span>{error}</span><button type="button" onClick={loadProducts}>Tentar novamente <Icon name="arrow" size={15} /></button></div>}
        {!loading && !error && visibleProducts.length === 0 && <div className="catalog-message">{search.trim() || category !== 'Tudo' ? 'Nenhum produto encontrado com os critérios selecionados.' : 'Nenhum produto disponível no momento.'}</div>}
        {!loading && !error && visibleProducts.length > 0 && <div className="product-grid">{visibleProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} onOpen={setSelectedProduct} onAdd={addToCart} />)}</div>}
      </section>
      <section className="closing-banner"><div className="closing-ring" aria-hidden="true"><span>D.</span></div><div><span className="eyebrow">DEMO STORE</span><h2>Encontre seu<br /><em>próximo favorito.</em></h2></div><a href="#colecao" aria-label="Voltar ao catálogo"><Icon name="arrow" size={22} /></a><span className="closing-vertical">PRODUTOS E VARIAÇÕES</span></section>
    </main>
    <footer className="site-footer"><a className="footer-wordmark" href="#inicio">DEMO STORE<span>®</span></a><span>CATÁLOGO</span><span>© 2026</span></footer>
    {notice && <div className="toast" role="status"><span className="toast-check">✓</span>{notice}<button type="button" onClick={() => setCartOpen(true)}>Ver sacola</button></div>}
    {cartOpen && <CartDrawer items={cart} onClose={() => setCartOpen(false)} onChangeQuantity={changeQuantity} onRemove={removeFromCart} />}
    {selectedProduct && <ProductDialog key={selectedProduct.id} product={selectedProduct} onClose={() => setSelectedProduct(null)} onAdd={addToCart} />}
  </div>;
}

export default App;
