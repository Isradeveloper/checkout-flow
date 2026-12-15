function handler(event) {
  var request = event.request;
  var uri = request.uri;

  // Only the SPA behavior runs this: rewrite deep links / client routes
  // (no file extension) to index.html. Real asset requests pass through.
  // API/auth/payment paths never reach here (own cache behaviors).
  if (uri.indexOf('/api/') === 0 || uri.indexOf('/external-gateway-api/') === 0) {
    return request;
  }

  var lastSegment = uri.substring(uri.lastIndexOf('/') + 1);
  if (lastSegment.indexOf('.') === -1) {
    request.uri = '/index.html';
  }

  return request;
}
