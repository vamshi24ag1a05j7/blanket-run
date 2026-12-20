
import { ItemType } from './inventory.model';

export type DeliveryStatus =
  | 'Claimed'
  | 'In Transit'
  | 'Delivered'
  | 'Cancelled';


export interface DeliveryClaim {

  volunteerId: string;

  collectionPointId: string;

  shelterRequestId: string;

  itemType: ItemType;

  quantity: number;

}


export interface DeliveryAction {

  version: number;

}


export type DeliveryActionType =
  | 'pickup'
  | 'complete'
  | 'cancel';


export interface Delivery extends DeliveryClaim {

  id: string;

  volunteerName: string;

  collectionPointName: string;

  shelterName: string;

  status: DeliveryStatus;

  version: number;

  createdAt: string;

  updatedAt: string;

  pickedUpAt?: string | null;

  deliveredAt?: string | null;

  cancelledAt?: string | null;
  parentDeliveryId?: string | null;

}
