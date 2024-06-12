/* tslint:disable */
/* eslint-disable */

// Generated using typescript-generator version 2.30.840 on 2022-06-23 18:17:18.

export interface Registration {
  id?: number;
  start?: Date;
  end?: Date;
  username?: string;
  title?: string;
  text?: string;
}

export interface ConflictCheckResponse {
  blockingRegistrations?: Registration[];
  shiftCausingRegistrations?: Registration[];
  unchangedRegistrations?: Registration[];
  shiftedRegistrations?: Registration[];
  blockedRegistrations?: Registration[];
}


export interface AssistantRegistration {
    start: Date;
    end: Date;
    title: string;
    text?: string;
}

export type AssistantState = 'INACTIVE' | 'RECORDING' | 'PROCESSING';