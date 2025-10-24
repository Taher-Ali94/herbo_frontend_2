import React, { createContext, useContext, useState, useEffect } from 'react';
import { AddressService, Address } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

/**
 * AddressContext - Manages user addresses from backend
 * - Fetches addresses from server on mount
 * - Provides CRUD operations
 * - No local storage, always syncs with backend
 */

interface AddressContextType {
    addresses: Address[];
    loading: boolean;
    error: string | null;
    selectedAddress: Address | null;
    fetchAddresses: () => Promise<void>;
    addAddress: (address: Omit<Address, '_id' | 'userId' | 'createdAt'>) => Promise<void>;
    updateAddress: (id: string, updates: Partial<Omit<Address, '_id' | 'userId' | 'createdAt'>>) => Promise<void>;
    deleteAddress: (id: string) => Promise<void>;
    selectAddress: (address: Address | null) => void;
}

const AddressContext = createContext<AddressContextType | undefined>(undefined);

export const AddressProvider = ({ children }: { children: React.ReactNode }) => {
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
    const { isAuthenticated } = useAuth();

    // Fetch addresses from backend
    const fetchAddresses = async () => {
        if (!isAuthenticated) {
            setAddresses([]);
            setSelectedAddress(null);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const response = await AddressService.getAll();
            const fetchedAddresses = response?.addresses || [];
            setAddresses(fetchedAddresses);

            // Auto-select the most recent address if none selected
            if (!selectedAddress && fetchedAddresses.length > 0) {
                setSelectedAddress(fetchedAddresses[0]);
            }
        } catch (err: any) {
            console.error('Failed to fetch addresses:', err);
            setError(err?.response?.data?.message || 'Failed to load addresses');
            setAddresses([]);
        } finally {
            setLoading(false);
        }
    };

    // Add new address
    const addAddress = async (addressData: Omit<Address, '_id' | 'userId' | 'createdAt'>) => {
        setLoading(true);
        setError(null);
        try {
            const response = await AddressService.add(addressData);
            const newAddress = response?.address;

            if (newAddress) {
                setAddresses(prev => [newAddress, ...prev]);
                setSelectedAddress(newAddress);
            }
        } catch (err: any) {
            console.error('Failed to add address:', err);
            setError(err?.response?.data?.message || 'Failed to add address');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    // Update existing address
    const updateAddress = async (id: string, updates: Partial<Omit<Address, '_id' | 'userId' | 'createdAt'>>) => {
        setLoading(true);
        setError(null);
        try {
            const response = await AddressService.update(id, updates);
            const updatedAddress = response?.address;

            if (updatedAddress) {
                setAddresses(prev =>
                    prev.map(addr => addr._id === id ? updatedAddress : addr)
                );

                if (selectedAddress?._id === id) {
                    setSelectedAddress(updatedAddress);
                }
            }
        } catch (err: any) {
            console.error('Failed to update address:', err);
            setError(err?.response?.data?.message || 'Failed to update address');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    // Delete address
    const deleteAddress = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            await AddressService.remove(id);

            setAddresses(prev => prev.filter(addr => addr._id !== id));

            if (selectedAddress?._id === id) {
                setSelectedAddress(addresses.length > 1 ? addresses[0] : null);
            }
        } catch (err: any) {
            console.error('Failed to delete address:', err);
            setError(err?.response?.data?.message || 'Failed to delete address');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    // Select address for checkout
    const selectAddress = (address: Address | null) => {
        setSelectedAddress(address);
    };

    // Fetch addresses when user logs in
    useEffect(() => {
        if (isAuthenticated) {
            fetchAddresses();
        } else {
            setAddresses([]);
            setSelectedAddress(null);
        }
    }, [isAuthenticated]);

    return (
        <AddressContext.Provider
            value={{
                addresses,
                loading,
                error,
                selectedAddress,
                fetchAddresses,
                addAddress,
                updateAddress,
                deleteAddress,
                selectAddress,
            }}
        >
            {children}
        </AddressContext.Provider>
    );
};

export const useAddress = () => {
    const ctx = useContext(AddressContext);
    if (!ctx) throw new Error('useAddress must be used within AddressProvider');
    return ctx;
};