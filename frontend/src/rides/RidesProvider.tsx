import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { RideCardData, RideTemplateSeed } from '../components/RideCard/types';
import { MOCK_AUTHOR, MOCK_FEED_RIDES, MOCK_TEMPLATES } from '../lib/mockRides';
import { RidesContext, type RidesValue, type TemplateDraft } from './RidesContext';
import { applyTemplateDate, todayDate, toTemplateSeed } from './templateRides';

export function RidesProvider({ children }: { children: ReactNode }) {
  const [feed, setFeed] = useState<RideCardData[]>(MOCK_FEED_RIDES);
  const [templateSeeds, setTemplateSeeds] = useState<RideTemplateSeed[]>(MOCK_TEMPLATES);
  const [templateDates, setTemplateDates] = useState<Record<string, string>>({});
  const publishedCount = useRef(0);
  const createdTemplateCount = useRef(0);

  const templates = useMemo(() => {
    const today = todayDate();
    return templateSeeds.map((seed) => applyTemplateDate(seed, templateDates[seed.id] ?? today));
  }, [templateSeeds, templateDates]);

  const publishTemplate = useCallback((template: RideCardData) => {
    publishedCount.current += 1;
    const published: RideCardData = {
      ...template,
      id: `feed-${template.id}-${publishedCount.current}`,
    };

    setFeed((previous) => [published, ...previous]);
  }, []);

  const createTemplate = useCallback((draft: TemplateDraft) => {
    createdTemplateCount.current += 1;
    const template: RideCardData = {
      id: `mock-template-new-${createdTemplateCount.current}`,
      author: MOCK_AUTHOR,
      role: draft.role,
      direction: draft.direction,
      date: todayDate(),
      departureAt: draft.departureAt,
      arrivalAt: draft.arrivalAt,
      from: draft.from,
      to: draft.to,
      price: draft.price,
      seats: draft.seats,
      description: draft.description,
    };

    setTemplateSeeds((previous) => [toTemplateSeed(template), ...previous]);
  }, []);

  const updateTemplate = useCallback((template: RideCardData) => {
    setTemplateSeeds((previous) =>
      previous.map((seed) => (seed.id === template.id ? toTemplateSeed(template) : seed))
    );
    setTemplateDates((previous) => ({ ...previous, [template.id]: template.date }));
  }, []);

  const deleteTemplate = useCallback((templateId: string) => {
    setTemplateSeeds((previous) => previous.filter((seed) => seed.id !== templateId));
    setTemplateDates((previous) => {
      if (!(templateId in previous)) return previous;
      const next = { ...previous };
      delete next[templateId];
      return next;
    });
  }, []);

  const resetTemplateDates = useCallback(() => {
    setTemplateDates({});
  }, []);

  const updateFeedRide = useCallback((ride: RideCardData) => {
    // TODO(backend): сохранять изменения поездки через API, чтобы их видели все пользователи.
    setFeed((previous) => previous.map((item) => (item.id === ride.id ? ride : item)));
  }, []);

  const deleteFeedRide = useCallback((rideId: string) => {
    // TODO(backend): удалять поездку через API.
    setFeed((previous) => previous.filter((item) => item.id !== rideId));
  }, []);

  const value = useMemo<RidesValue>(
    () => ({
      feed,
      templates,
      publishTemplate,
      createTemplate,
      updateTemplate,
      deleteTemplate,
      resetTemplateDates,
      updateFeedRide,
      deleteFeedRide,
    }),
    [
      feed,
      templates,
      publishTemplate,
      createTemplate,
      updateTemplate,
      deleteTemplate,
      resetTemplateDates,
      updateFeedRide,
      deleteFeedRide,
    ]
  );

  return <RidesContext.Provider value={value}>{children}</RidesContext.Provider>;
}
