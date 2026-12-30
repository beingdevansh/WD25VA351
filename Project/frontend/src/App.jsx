import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = '/api';

const CATEGORIES = [
    'Academic Books & Notes',
    'Electronics & Gadgets',
    'Hostel Essentials',
    'Lab Tools',
    'Miscellaneous',
];

export default function App() {
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All');
    const [showAddModal, setShowAddModal] = useState(false);
    const [reserveItem, setReserveItem] = useState(null);
    const [reservationResult, setReservationResult] = useState(null);
    const [isReserving, setIsReserving] = useState(false);

    const [newTitle, setNewTitle] = useState('');
    const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
    const [newPrice, setNewPrice] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newFile, setNewFile] = useState(null);
    const [fileInputKey, setFileInputKey] = useState(0);
    const [sellerEmail, setSellerEmail] = useState('');

    const [buyerName, setBuyerName] = useState('');
    const [buyerContact, setBuyerContact] = useState('');

    const fetchItems = useCallback(async (signal) => {
        try {
            const res = await fetch(
                `${API_BASE}/items?category=${encodeURIComponent(category)}&search=${encodeURIComponent(search)}`,
                { signal }
            );
            if (!res.ok) {
                console.error('Failed to fetch marketplace items:', res.status);
                setItems([]);
                return;
            }
            const data = await res.json();
            setItems(Array.isArray(data) ? data : []);
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('Error fetching marketplace items:', err);
            }
        }
    }, [category, search]);

    useEffect(() => {
        const controller = new AbortController();
        const timer = setTimeout(() => {
            fetchItems(controller.signal);
        }, 200);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [fetchItems]);

    const handleCreateListing = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('title', newTitle);
        formData.append('category', newCategory);
        formData.append('price', newPrice);
        formData.append('description', newDesc);
        formData.append('sellerEmail', sellerEmail);
        if (newFile) formData.append('image', newFile);

        try {
            const res = await fetch(`${API_BASE}/items`, {
                method: 'POST',
                body: formData,
            });

            if (res.ok) {
                setShowAddModal(false);
                setNewTitle('');
                setNewCategory(CATEGORIES[0]);
                setNewPrice('');
                setNewDesc('');
                setNewFile(null);
                setFileInputKey((k) => k + 1);
                fetchItems();
                setSellerEmail('');
            } else {
                const error = await res.json();
                alert(error.error || 'Failed to publish item.');
            }
        } catch (err) {
            console.error('Listing error:', err);
        }
    };

    const handleReserve = async (e) => {
        e.preventDefault();
        if (!reserveItem || isReserving) return;
        setIsReserving(true);

        try {
            const res = await fetch(`${API_BASE}/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    itemId: reserveItem._id,
                    buyerName,
                    buyerContact,
                }),
            });

            if (res.ok) {
                const result = await res.json();
                setReservationResult({
                    title: reserveItem.title,
                    price: reserveItem.price,
                    emailSent: result.emailSent === true,
                });
                setReserveItem(null);
                setBuyerName('');
                setBuyerContact('');
                fetchItems();
            } else {
                const error = await res.json();
                alert(error.error || 'Failed to reserve item.');
            }
        } catch (err) {
            console.error('Reservation error:', err);
            alert('Unable to confirm reservation. Please refresh and check availability.');
        } finally {
            setIsReserving(false);
        }
    };

    return (
        <div>
            <header className="header">
                <div className="logo">UniTrade<span>.</span></div>
                <span className="header-caption">Your campus marketplace</span>
                <button className="btn-primary" onClick={() => setShowAddModal(true)}>
                    <span aria-hidden="true" className="button-plus">+</span> List an Item
                </button>
            </header>

            <main className="container">
                <section className="hero">
                    <div className="hero-content">
                        <h1>Find more.<br /><span>Spend less.</span></h1>
                        <p>Buy, sell and discover campus essentials — right here at your college.</p>
                        <div className="search-wrap">
                            <span className="search-symbol" aria-hidden="true"></span>
                            <input
                                type="search"
                                className="search-input"
                                aria-label="Search marketplace listings"
                                placeholder="Search books, cycles, drafters, gadgets..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>
                </section>

                <div className="controls-bar" role="group" aria-label="Filter by category">
                    {['All', ...CATEGORIES].map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            data-category={cat}
                            className={`category-chip ${category === cat ? 'active' : ''}`}
                            aria-pressed={category === cat}
                            onClick={() => setCategory(cat)}
                        >
                            {cat === 'All' ? 'All items' : cat}
                        </button>
                    ))}
                </div>

                <div className="section-heading">
                    <h2>Explore listings</h2>
                    <span>{items.length} {items.length === 1 ? 'item' : 'items'}</span>
                </div>

                {items.length === 0 ? (
                    <div className="empty-state">
                        <h3>No listings found</h3>
                        <p>Try a different search or browse all categories.</p>
                        {(search || category !== 'All') && (
                            <button type="button" className="btn-secondary" onClick={() => { setSearch(''); setCategory('All'); }}>Clear filters</button>
                        )}
                    </div>
                ) : (
                    <div className="product-grid">
                        {items.map((item) => (
                            <div key={item._id} className="product-card" data-category={item.category}>
                                <div className="card-image-wrap">
                                    <img src={item.imageUrl} alt={item.title} className="card-image" />
                                </div>
                                <div className="card-body">
                                    <span className="card-category">{item.category}</span>
                                    <h3 className="card-title">{item.title}</h3>
                                    <p className="card-desc">{item.description}</p>
                                    <div className="card-footer">
                                        <span className="card-price">₹{Number(item.price).toLocaleString('en-IN')}</span>
                                        <button
                                            type="button"
                                            className="btn-reserve"
                                            onClick={() => setReserveItem(item)}
                                        >
                                            Reserve
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal-content listing-modal" role="dialog" aria-modal="true" aria-labelledby="listing-title">
                        <h2 className="modal-title" id="listing-title">List an Item for Sale</h2>
                        <form className="listing-form" onSubmit={handleCreateListing}>
                            <div className="form-group full-width">
                                <label htmlFor="listing-title-input">Title</label>
                                <input
                                    id="listing-title-input"
                                    type="text"
                                    required
                                    placeholder="e.g. Engineering Drawing Kit / Mini Drafter"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="listing-category">Category</label>
                                <select id="listing-category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                                    {CATEGORIES.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label htmlFor="listing-price">Price (₹ INR)</label>
                                <input id="listing-price"
                                    type="number"
                                    min="0"
                                    step="1"
                                    required
                                    placeholder="500"
                                    value={newPrice}
                                    onChange={(e) => setNewPrice(e.target.value)}
                                />
                            </div>
                            <div className="form-group full-width">
                                <label htmlFor="listing-desc">Description</label>
                                <textarea id="listing-desc"
                                    rows="3"
                                    maxLength={100}
                                    placeholder="Condition, year of purchase, hostel block / pickup location..."
                                    value={newDesc}
                                    onChange={(e) => setNewDesc(e.target.value)}
                                    
                                />
                                <small className="character-count">
                                    {newDesc.length}/100
                                </small>
                            </div>
                            <div className="form-group">
                                <label htmlFor="listing-email">Seller Email</label>
                                <input id="listing-email"
                                    type="email"
                                    required
                                    placeholder="Enter your email address"
                                    value={sellerEmail}
                                    onChange={(e) => setSellerEmail(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="listing-photo">Product Photo</label>
                                <input id="listing-photo"
                                    key={fileInputKey}
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setNewFile(e.target.files[0])}
                                />
                            </div>
                            <div className="modal-actions full-width">
                                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary">
                                    Publish Item
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {reserveItem && (
                <div className="modal-overlay">
                    <div className="modal-content reserve-modal" role="dialog" aria-modal="true" aria-labelledby="reserve-title">
                        <h2 className="modal-title" id="reserve-title">Reserve: {reserveItem.title}</h2>
                        <p className="modal-description">
                            Confirm your contact details so the seller can coordinate campus pickup with you.
                        </p>
                        <form onSubmit={handleReserve}>
                            <div className="form-group">
                                <label htmlFor="buyer-name">Your Name</label>
                                <input id="buyer-name"
                                    type="text"
                                    required
                                    placeholder="Rahul Sharma"
                                    value={buyerName}
                                    onChange={(e) => setBuyerName(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="buyer-contact">Contact Info (Mobile / WhatsApp or College Email)</label>
                                <input id="buyer-contact"
                                    type="text"
                                    required
                                    placeholder="+91 98765 43210 or rollno@college.ac.in"
                                    value={buyerContact}
                                    onChange={(e) => setBuyerContact(e.target.value)}
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" disabled={isReserving} onClick={() => setReserveItem(null)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-reserve" disabled={isReserving}>
                                    {isReserving ? 'Reserving…' : `Confirm Reservation (₹${Number(reserveItem.price).toLocaleString('en-IN')})`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {reservationResult && (
                <div className="modal-overlay reservation-overlay">
                    <div className="modal-content reservation-success" role="dialog" aria-modal="true" aria-labelledby="reservation-success-title">
                        <div className="reservation-check" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6" /></svg>
                        </div>
                        <h2 id="reservation-success-title">Reservation Successful!</h2>
                        <p className="reservation-subtitle">You have successfully reserved this item.</p>
                        <div className="reservation-summary">
                            <div><small>Reserved item</small><strong>{reservationResult.title}</strong></div>
                            <strong>₹{Number(reservationResult.price).toLocaleString('en-IN')}</strong>
                        </div>
                        <div className={`reservation-notice ${reservationResult.emailSent ? 'notice-sent' : 'notice-warning'}`}>
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
                            <span>{reservationResult.emailSent ? 'Seller notification sent via email' : 'Seller notification could not be sent'}</span>
                        </div>
                        <p className="reservation-subtitle">{reservationResult.emailSent ? 'The seller can contact you to complete the deal.' : 'Please contact the marketplace administrator for assistance.'}</p>
                        <button autoFocus type="button" className="btn-reserve reservation-continue" onClick={() => setReservationResult(null)} onKeyDown={(e) => { if (e.key === 'Escape') setReservationResult(null); if (e.key === 'Tab') e.preventDefault(); }}>Continue Shopping</button>
                    </div>
                </div>
            )}
        </div>
    );
}
