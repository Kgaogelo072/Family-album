import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  
  if (!user) return null;
  
  return (
    <nav className="bg-indigo-600 text-white shadow-lg">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <Link to="/timeline" className="text-2xl font-bold">
            Family Album
          </Link>
          
          <div className="flex items-center gap-6">
            <Link to="/timeline" className="hover:text-indigo-200 transition">
              Timeline
            </Link>
            
            {user.role === 'admin' && (
              <Link to="/admin" className="hover:text-indigo-200 transition">
                Admin
              </Link>
            )}
            
            <div className="flex items-center gap-4">
              <span className="text-sm">
                {user.email} {user.role === 'admin' && '(Admin)'}
              </span>
              <button
                onClick={handleLogout}
                className="bg-indigo-700 hover:bg-indigo-800 px-4 py-2 rounded transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
