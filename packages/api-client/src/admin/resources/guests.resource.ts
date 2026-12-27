import {
  deleteApiV1AdminGuestsId,
  getApiV1AdminGuests,
  getApiV1AdminGuestsId,
  patchApiV1AdminGuestsId,
  patchApiV1AdminGuestsIdStatus,
  postApiV1AdminGuests
} from "../../generated/admin-guests/admin-guests";

export const createGuestsResource = () => ({
  list: getApiV1AdminGuests,
  get: getApiV1AdminGuestsId,
  create: postApiV1AdminGuests,
  update: patchApiV1AdminGuestsId,
  changeStatus: patchApiV1AdminGuestsIdStatus,
  remove: deleteApiV1AdminGuestsId
});
