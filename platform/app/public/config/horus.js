/** @type {AppTypes.Config} */
window.config = {
  routerBasename: '/',
  showStudyList: true,
  showLoadingIndicator: true,
  showWarningMessageForCrossOrigin: false,
  showCPUFallbackMessage: true,
  strictZSpacingForVolumeViewport: true,
  groupEnabledModesFirst: true,
  experimentalStudyBrowserSort: false,
  extensions: [],
  modes: [],
  defaultDataSourceName: 'horusGateway',
  dataSources: [
    {
      namespace: '@ohif/extension-default.dataSourcesModule.dicomweb',
      sourceName: 'horusGateway',
      configuration: {
        friendlyName: 'Horus Gateway',
        name: 'horusGateway',
        qidoRoot: '/dicom-web',
        wadoRoot: '/dicom-web',
        wadoUriRoot: '/dicom-web',
        qidoSupportsIncludeField: false,
        imageRendering: 'wadors',
        thumbnailRendering: 'wadors',
        enableStudyLazyLoad: true,
        supportsFuzzyMatching: false,
        supportsWildcard: false,
        omitQuotationForMultipartRequest: true,
        dicomUploadEnabled: true,
        bulkDataURI: {
          enabled: true,
          relativeResolution: 'studies',
        },
      },
    },
    {
      namespace: '@ohif/extension-default.dataSourcesModule.dicomlocal',
      sourceName: 'dicomlocal',
      configuration: {
        friendlyName: 'Local Files',
      },
    },
  ],
  studyPrefetcher: {
    enabled: true,
    displaySetsCount: 2,
    maxNumPrefetchRequests: 10,
    order: 'closest',
  },
  maxNumRequests: {
    interaction: 100,
    thumbnail: 75,
    prefetch: 25,
  },
  httpErrorHandler: error => {
    console.warn(`HTTP Error Handler (status: ${error.status})`, error);
  },
  windowLevelPresets: {
    1: { description: 'Soft Tissue', window: 400, level: 40 },
    2: { description: 'Lung', window: 1500, level: -600 },
    3: { description: 'Bone', window: 2500, level: 480 },
    4: { description: 'Brain', window: 80, level: 40 },
    5: { description: 'Liver', window: 150, level: 90 },
    6: { description: 'Mediastinum', window: 350, level: 50 },
    7: { description: 'Stroke', window: 40, level: 40 },
    8: { description: 'Subdural', window: 200, level: 80 },
    9: { description: 'Posterior Fossa', window: 150, level: 60 },
    10: { description: 'Spine', window: 300, level: 40 },
  },
};
