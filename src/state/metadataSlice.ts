import { createSlice } from "@reduxjs/toolkit";

export interface MetadataState {
  stale: boolean;
  loggedOut: boolean;
}

const initialState: MetadataState = {
  stale: false,
  loggedOut: false,
};

export const metadataSlice = createSlice({
  name: "metadata",
  initialState,
  reducers: {
    setStale: (state) => {
      state.stale = true;
    },
    setLoggedOut: (state) => {
      state.loggedOut = true;
    },
  },
});

export default metadataSlice;
