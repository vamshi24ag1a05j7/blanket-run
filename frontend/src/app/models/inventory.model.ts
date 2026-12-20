
export type ItemType = 'Blanket' | 'Jacket';

export interface CollectionPoint {
  id: string;
  name: string;
  address: string;
  contact: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CollectionPointCreate {
  name: string;
  address: string;
  contact: string;
}

export interface InventoryItem {
  id: string;
  collectionPointId: string;
  itemType: ItemType;

  totalQuantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  inTransitQuantity: number;
  deliveredQuantity: number;

  version: number;
  updatedAt: string;
}

export interface DonationCreate {
  collectionPointId: string;
  itemType: ItemType;
  quantity: number;
}

export interface InventorySummary {
  totalBlankets: number;
  totalJackets: number;
  totalQuantity: number;
  totalAvailable: number;
  totalReserved: number;
  totalInTransit: number;
  totalDelivered: number;
}
