
import { useState, useEffect } from 'react';
import { 
  User, Warehouse, Material, MaterialCategory, 
  InventoryItem, Transaction, ITAsset, MaintenanceTicket, AuditLog, TransactionType 
} from './types';
import { 
  INITIAL_USERS, INITIAL_WAREHOUSES, INITIAL_MATERIALS, 
  INITIAL_CATEGORIES, INITIAL_INVENTORY, INITIAL_ASSETS, INITIAL_MAINTENANCE 
} from './constants';

const STORAGE_KEY = 'it_inventory_data_v1';

interface AppState {
  users: User[];
  warehouses: Warehouse[];
  materials: Material[];
  categories: MaterialCategory[];
  inventory: InventoryItem[];
  transactions: Transaction[];
  assets: ITAsset[];
  maintenance: MaintenanceTicket[];
  logs: AuditLog[];
  currentUser: User | null;
}

const getInitialState = (): AppState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Error parsing saved state', e);
    }
  }
  return {
    users: INITIAL_USERS,
    warehouses: INITIAL_WAREHOUSES,
    materials: INITIAL_MATERIALS,
    categories: INITIAL_CATEGORIES,
    inventory: INITIAL_INVENTORY,
    transactions: [],
    assets: INITIAL_ASSETS,
    maintenance: INITIAL_MAINTENANCE,
    logs: [],
    currentUser: INITIAL_USERS[0],
  };
};

export const useAppStore = () => {
  const [state, setState] = useState<AppState>(getInitialState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const addLog = (action: string, details: string) => {
    const newLog: AuditLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      userId: state.currentUser?.id || 'unknown',
      action,
      details,
    };
    setState(prev => ({ ...prev, logs: [newLog, ...prev.logs].slice(0, 1000) }));
  };

  const updateInventory = (warehouseId: string, materialId: string, delta: number) => {
    setState(prev => {
      const existingIdx = prev.inventory.findIndex(
        i => i.warehouseId === warehouseId && i.materialId === materialId
      );
      
      let newInventory = [...prev.inventory];
      if (existingIdx >= 0) {
        newInventory[existingIdx] = {
          ...newInventory[existingIdx],
          quantity: newInventory[existingIdx].quantity + delta
        };
      } else {
        newInventory.push({ warehouseId, materialId, quantity: delta });
      }
      return { ...prev, inventory: newInventory };
    });
  };

  const performTransaction = (tx: Omit<Transaction, 'id' | 'createdBy' | 'date'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const date = new Date().toISOString();
    const user = state.currentUser?.fullName || 'System';
    
    // Fixed: Map Omit version correctly to Transaction type
    const newTx: Transaction = {
      ...tx,
      id,
      date,
      user,
      createdBy: user,
    } as Transaction;

    // Use enum members instead of string literals
    // Fixed: used productId as it is the primary field in types.ts Transaction
    const materialId = tx.materialId || tx.productId;
    if (tx.type === TransactionType.IN) {
      updateInventory(tx.toWarehouseId!, materialId, tx.quantity);
    } else if (tx.type === TransactionType.OUT) {
      updateInventory(tx.fromWarehouseId!, materialId, -tx.quantity);
    } else if (tx.type === TransactionType.TRANSFER) {
      updateInventory(tx.fromWarehouseId!, materialId, -tx.quantity);
      updateInventory(tx.toWarehouseId!, materialId, tx.quantity);
    }

    setState(prev => ({ ...prev, transactions: [newTx, ...prev.transactions] }));
    addLog(`${tx.type} Material`, `Material ID: ${materialId}, Qty: ${tx.quantity}`);
  };

  return { 
    state, 
    setState, 
    performTransaction,
    addLog
  };
};
