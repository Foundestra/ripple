// Copyright The OpenTelemetry Authors
// SPDX-License-Identifier: Apache-2.0

use uuid::Uuid;

pub trait TrackingId {
    fn as_tracking_id(&self) -> String {
        Uuid::new_v4().to_string()
    }
}

pub struct UuidTracking;

impl TrackingId for UuidTracking {}

/// returns a tracking ID
pub fn create_tracking_id() -> String {
    UuidTracking.as_tracking_id()
}
