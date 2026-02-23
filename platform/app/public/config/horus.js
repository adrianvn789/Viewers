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
  investigationalUseDialog: {
    option: 'never',
  },
  whiteLabeling: {
    createLogoComponentFn: function(React) {
      return React.createElement('a', {
        href: '/',
        style: { display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' },
      }, [
        // Eye of Horus SVG -- monochrome gold, medical-clean style
        React.createElement('svg', {
          key: 'icon',
          width: '28',
          height: '28',
          viewBox: '0 0 64 64',
          fill: 'none',
          xmlns: 'http://www.w3.org/2000/svg',
        }, [
          // Outer eye shape
          React.createElement('path', {
            key: 'eye-outer',
            d: 'M4 32 C4 32 16 12 32 12 C48 12 60 32 60 32 C60 32 48 44 32 44 C16 44 4 32 4 32Z',
            stroke: '#D4AF37',
            strokeWidth: '2.5',
            fill: 'none',
            strokeLinejoin: 'round',
          }),
          // Iris circle
          React.createElement('circle', {
            key: 'iris',
            cx: '32',
            cy: '30',
            r: '10',
            stroke: '#D4AF37',
            strokeWidth: '2',
            fill: 'none',
          }),
          // Pupil
          React.createElement('circle', {
            key: 'pupil',
            cx: '32',
            cy: '30',
            r: '4',
            fill: '#D4AF37',
          }),
          // Teardrop / tail (distinctive Eye of Horus element)
          React.createElement('path', {
            key: 'tail',
            d: 'M32 44 C32 44 28 52 24 56',
            stroke: '#D4AF37',
            strokeWidth: '2.5',
            strokeLinecap: 'round',
            fill: 'none',
          }),
          // Brow line
          React.createElement('path', {
            key: 'brow',
            d: 'M8 24 C8 24 20 8 36 8 C48 8 56 18 58 24',
            stroke: '#D4AF37',
            strokeWidth: '2',
            strokeLinecap: 'round',
            fill: 'none',
          }),
        ]),
        // "HORUS MEDICAL" text
        React.createElement('span', {
          key: 'text',
          style: {
            fontFamily: 'Montserrat, sans-serif',
            fontSize: '15px',
            fontWeight: '600',
            letterSpacing: '0.08em',
            color: '#E8E8E8',
          },
        }, 'HORUS MEDICAL'),
      ]);
    },
  },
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
