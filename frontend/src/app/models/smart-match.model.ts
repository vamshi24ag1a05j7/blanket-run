import { ItemType } from './inventory.model';
import { Priority } from './shelter.model';


export interface MatchScore {

  priorityScore: number;

  fulfillmentScore: number;

  capacityScore: number;

  stockScore: number;

  totalScore: number;

}


export interface SmartMatch {

  id: string;

  shelterRequestId: string;

  shelterName: string;

  shelterAddress: string;

  priority: Priority;

  pendingQuantity: number;

  collectionPointId: string;

  collectionPointName: string;

  collectionPointAddress: string;

  availableQuantity: number;

  volunteerId: string;

  volunteerName: string;

  volunteerLocation: string;

  vehicleType: string;

  volunteerCapacity: number;

  itemType: ItemType;

  recommendedQuantity: number;

  score: MatchScore;

  reasons: string[];

}


export interface SmartMatchResult {

  totalMatches: number;

  returnedMatches: number;

  generatedAt: string;

  matches: SmartMatch[];

}