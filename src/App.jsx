import React from 'react';
import { 
  Bell, 
  Search, 
  Dumbbell, 
  Utensils, 
  Calendar, 
  Wrench, 
  IdCard, 
  Grid, 
  CreditCard, 
  Clock, 
  Home, 
  MapPin, 
  User 
} from 'lucide-react';
import './index.css';

export default function App() {
  return (
    <div className="mobile-container">
      {/* Header Section */}
      <header className="header shadow-bg">
        <div className="header-top">
          <div className="brand-logo">
            <div className="logo-icon">M</div>
            <div className="logo-text">
              <span className="brand-name">Maryville</span>
              <span className="brand-sub">UNIVERSITY</span>
            </div>
          </div>
          <button className="icon-btn" aria-label="Notifications">
            <Bell size={20} />
          </button>
        </div>

        <div className="date-weather">
          Monday, November 2 • 52°F
        </div>

        <h1 className="greeting">Good morning, Saint</h1>

        {/* Search Bar */}
        <div className="search-bar">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search buildings, events, services..." 
            className="search-input"
          />
        </div>
      </header>

      {/* Quick Access Menu Grid */}
      <section className="quick-menu-card">
        <div className="grid-menu">
          <button className="menu-item">
            <div className="menu-icon-bg bg-pink">
              <Dumbbell size={22} className="icon-pink" />
            </div>
            <span>Gym</span>
          </button>

          <button className="menu-item">
            <div className="menu-icon-bg bg-yellow">
              <Utensils size={22} className="icon-yellow" />
            </div>
            <span>Dining</span>
          </button>

          <button className="menu-item">
            <div className="menu-icon-bg bg-blue">
              <Calendar size={22} className="icon-blue" />
            </div>
            <span>Events</span>
          </button>

          <button className="menu-item">
            <div className="menu-icon-bg bg-gray">
              <Wrench size={22} className="icon-gray" />
            </div>
            <span>Work Order</span>
          </button>

          <button className="menu-item">
            <div className="menu-icon-bg bg-purple">
              <IdCard size={22} className="icon-purple" />
            </div>
            <span>Saints ID</span>
          </button>

          <button className="menu-item">
            <div className="menu-icon-bg bg-red-light">
              <Grid size={22} className="icon-red" />
            </div>
            <span>More</span>
          </button>
        </div>
      </section>

      {/* Info Cards Grid */}
      <div className="info-cards-grid">
        <div className="info-card">
          <div className="card-header-icon bg-pink">
            <CreditCard size={18} className="icon-pink" />
          </div>
          <div className="card-label">Dining Dollars</div>
          <div className="card-value">$142.50</div>
        </div>

        <div className="info-card">
          <div className="card-header-icon bg-blue">
            <Clock size={18} className="icon-blue" />
          </div>
          <div className="card-label">Next Class</div>
          <div className="card-value">10:00 AM</div>
          <div className="card-subtext">BIO 210 · Kernaghan Hall</div>
        </div>
      </div>

      {/* Dining Hours Section */}
      <section className="dining-section">
        <div className="section-header">
          <h2>Dining Hours</h2>
          <a href="#menus" className="section-link">Menus</a>
        </div>

        <div className="dining-card">
          <div className="dining-card-left">
            <div className="dining-icon-bg">
              <Utensils size={20} />
            </div>
            <div className="dining-info">
              <h3>Gander Dining Hall</h3>
              <p>Breakfast until 10:30 AM</p>
            </div>
          </div>
          <span className="badge-open">
            <span className="dot"></span> Open
          </span>
        </div>
      </section>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <button className="nav-item active">
          <Home size={20} />
          <span>Home</span>
        </button>
        <button className="nav-item">
          <MapPin size={20} />
          <span>Map</span>
        </button>
        <div className="nav-item fab-wrapper">
          <button className="fab-button" aria-label="Saints ID">
            <Grid size={24} />
          </button>
          <span className="fab-label">Saints ID</span>
        </div>
        <button className="nav-item">
          <Calendar size={20} />
          <span>Calendar</span>
        </button>
        <button className="nav-item">
          <User size={20} />
          <span>Profile</span>
        </button>
      </nav>
    </div>
  );
}