#import "AppDelegate.h"

/// Named in Info.plist. Apps built with the iOS 27 SDK must use scenes, otherwise iOS 27 stops them at launch.
@interface SceneDelegate : UIResponder <UIWindowSceneDelegate>
@property (nonatomic, strong) UIWindow *window;
@end

@implementation SceneDelegate

- (void)scene:(UIScene *)scene
    willConnectToSession:(UISceneSession *)session
                 options:(UISceneConnectionOptions *)connectionOptions
{
  AppDelegate *app = (AppDelegate *)UIApplication.sharedApplication.delegate;
  self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
  [app.reactNativeFactory startReactNativeWithModuleName:app.moduleName
                                                inWindow:self.window
                                       initialProperties:app.initialProps
                                       connectionOptions:connectionOptions];
}

@end
