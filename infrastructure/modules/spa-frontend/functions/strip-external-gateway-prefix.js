function handler(event) {
  var request = event.request;
  var uri = request.uri;
  if (uri.indexOf('/external-gateway-api/') === 0) {
    request.uri = uri.slice('/external-gateway-api'.length); // '/external-gateway-api/tokens/cards' -> '/tokens/cards'
  } else if (uri === '/external-gateway-api') {
    request.uri = '/';
  }
  return request;
}
