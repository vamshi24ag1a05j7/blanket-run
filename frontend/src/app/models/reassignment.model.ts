import { ItemType } from './inventory.model';
import { Priority } from './shelter.model';

export interface AffectedDelivery {

  deliveryId: string;
  volunteerId: string;
  volunteerName: string;
  collectionPointName: string;
  itemType: ItemType;
  quantity: number;
  status: 'Claimed' | 'In Transit';
  suggestedReassignmentQuantity: number;
  version: number;

}

export interface ReassignmentAlert {

  shelterRequestId: string;
  shelterName: string;
  itemType: ItemType;
  priority: Priority;
  requestedQuantity: number;
  allocatedQuantity: number;
  deliveredQuantity: number;
  excessQuantity: number;
  shelterVersion: number;
  affectedDeliveries: AffectedDelivery[];

}

export interface ShelterRecommendation {

  shelterRequestId: string;
  shelterName: string;
  address: string;
  itemType: ItemType;
  priority: Priority;
  pendingQuantity: number;
  recommendedQuantity: number;
  version: number;
  reason: string;

}

export interface ReassignmentRecommendations {

  sourceShelterId: string;
  sourceShelterName: string;
  itemType: ItemType;
  excessQuantity: number;
  totalRecommendedQuantity: number;
  remainingExcessQuantity: number;
  recommendations: ShelterRecommendation[];

}

export interface ReassignmentInput {

  deliveryId: string;
  targetShelterId: string;
  quantity: number;
  deliveryVersion: number;
  sourceShelterVersion: number;
  targetShelterVersion: number;

}

export interface ReassignmentResult {

  reassignmentId: string;
  originalDeliveryId: string;
  reassignedDeliveryId: string;
  sourceShelterId: string;
  targetShelterId: string;
  quantity: number;
  remainingQuantity: number;
  reassignmentType: 'Full' | 'Partial';
  createdAt: string;
  message: string;

}

export interface ReassignmentHistory {

  id: string;
  originalDeliveryId: string;
  reassignedDeliveryId: string;
  sourceShelterName: string;
  targetShelterName: string;
  itemType: ItemType;
  quantity: number;
  remainingQuantity: number;
  reassignmentType: 'Full' | 'Partial';
  createdAt: string;

}