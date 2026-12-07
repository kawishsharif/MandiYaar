export type ClientStack = {
  Tabs: undefined; Cart: undefined; Product: { id: string }; OrderPlaced: { id: string }; OrderDetail: { id: string }; Pay: undefined; Notifications: undefined; Standing: undefined; Bills: undefined;
};

export type MandiStack = { Tabs: undefined; Buy: { productId: string; unit: string }; Short: { productId: string; unit: string }; Handover: undefined; Settings: undefined };
