import type { EpisodeEditorFormValues, EpisodesQueryParams } from "./types/episode.types";

export const episodesListDefaultParams: EpisodesQueryParams = {
  page: 1,
  pageSize: 5,
  sortBy: "number",
  descending: true,
  search: ""
};

export const episodeEditorDefaultValues: EpisodeEditorFormValues = {
  title: "",
  guestIds: [],
  version: null,
  shortDescription: "",
  description: "",
  url: "",
  audioUrl: "",
  durationSeconds: "",
  slug: "",
  imageUrl: "",
  tags: "",
  publishedAt: "",
  number: "",
  categoryId: ""
};
